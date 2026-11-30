const PHARMEASY_SITEMAP =
  'https://pharmeasy.in/sitemaps/sitemap-prescription-medicines.xml';
const PHARMEASY_SITEMAP_HOST = 'pharmeasy.in';
const MAX_SITEMAPS = 40;
const MAX_SITEMAP_BYTES = 8 * 1024 * 1024;
const MAX_PRODUCT_BYTES = 2 * 1024 * 1024;
const TATA_1MG_SITEMAP = 'https://www.1mg.com/sitemap.xml';
const TATA_1MG_HOST = 'www.1mg.com';
const TATA_1MG_MAX_SITEMAPS = 150;
const TATA_1MG_SHARDS_PER_CRON = 3;
const TATA_1MG_SITEMAP_BYTES = 8 * 1024 * 1024;
const TATA_1MG_PRODUCT_BYTES = 2 * 1024 * 1024;
const TATA_1MG_INDEX_MAX_AGE_MS = 24 * 60 * 60 * 1000;

const DEFAULT_ALLOWED_ORIGINS = [
  'https://subratamaity.github.io',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];
const inFlightLookups = new Map();

function allowedOrigins(env) {
  const configured = env.ALLOWED_ORIGINS
    ?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return configured?.length ? configured : DEFAULT_ALLOWED_ORIGINS;
}

function jsonResponse(request, env, body, status = 200) {
  const origin = request.headers.get('Origin');
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  });
  if (origin && allowedOrigins(env).includes(origin)) {
    headers.set('Access-Control-Allow-Origin', origin);
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function cacheKeyFor(origin, sourceUrl) {
  return new Request(`${origin}/__source-cache/${encodeURIComponent(sourceUrl)}`);
}

async function readLimitedText(response, maxBytes) {
  const contentLength = Number(response.headers.get('Content-Length'));
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new Error('Source response exceeded the size limit.');
  }
  if (!response.body) return '';

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw new Error('Source response exceeded the size limit.');
    }
    text += decoder.decode(value, { stream: true });
  }
  return text + decoder.decode();
}

async function fetchSourceText(
  sourceUrl,
  origin,
  ctx,
  ttlSeconds,
  maxBytes,
  useCache = true,
  sourceName = 'PharmEasy'
) {
  const cache = caches.default;
  const cacheKey = cacheKeyFor(origin, sourceUrl);
  const cached = useCache ? await cache.match(cacheKey) : undefined;
  if (cached) return cached.text();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  let response;
  let text;
  try {
    response = await fetch(sourceUrl, {
      headers: { 'User-Agent': 'MedicineAssistantLookup/1.0' },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`${sourceName} returned HTTP ${response.status}.`);
    }
    text = await readLimitedText(response, maxBytes);
  } finally {
    clearTimeout(timeout);
  }

  if (useCache) {
    const cachedResponse = new Response(text, {
      headers: {
        'Content-Type': response.headers.get('Content-Type') ?? 'text/plain; charset=utf-8',
        'Cache-Control': `public, max-age=${ttlSeconds}`,
      },
    });
    ctx.waitUntil(
      cache.put(cacheKey, cachedResponse).catch((error) => {
        console.warn('Could not cache a PharmEasy source response.', error);
      })
    );
  }
  return text;
}

function normalizeName(value) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function isTata1mgSitemap(value) {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      url.hostname === TATA_1MG_HOST &&
      !url.search &&
      !url.hash &&
      /^\/sitemap_(?:drugs|otc)_\d+\.xml$/.test(url.pathname)
    );
  } catch {
    return false;
  }
}

function isTata1mgProductUrl(value) {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      url.hostname === TATA_1MG_HOST &&
      !url.search &&
      !url.hash &&
      /^\/(?:drugs|otc)\/[a-z0-9-]+$/i.test(url.pathname)
    );
  } catch {
    return false;
  }
}

function extractTata1mgSitemapUrls(xml) {
  return [...xml.matchAll(/<loc>(.*?)<\/loc>/gs)]
    .map((match) => match[1].trim().replace(/&amp;/g, '&'))
    .filter(isTata1mgSitemap)
    .sort(
      (left, right) =>
        Number(new URL(right).pathname.startsWith('/sitemap_otc_')) -
        Number(new URL(left).pathname.startsWith('/sitemap_otc_'))
    );
}

function extractTata1mgProductUrls(xml) {
  return [
    ...new Set(
      [...xml.matchAll(/<loc>(.*?)<\/loc>/gs)]
        .map((match) => match[1].trim().replace(/&amp;/g, '&'))
        .filter(isTata1mgProductUrl)
        .map((value) => new URL(value).href)
    ),
  ];
}

function normalizeTata1mgSlug(productUrl) {
  const slug = new URL(productUrl).pathname.split('/').pop() ?? '';
  return normalizeName(slug.replace(/(?:-?otc)?\d+$/i, '').replace(/-+$/, ''));
}

function matchesTata1mgName(name, candidate) {
  const normalizedName = normalizeName(name);
  if (normalizedName.length < 3) return false;

  const tokens = candidate
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  let prefix = '';
  for (const token of tokens) {
    prefix += token;
    if (prefix.length >= normalizedName.length) return prefix === normalizedName;
  }
  return false;
}

function tata1mgSlug(productUrl) {
  const slug = new URL(productUrl).pathname.split('/').pop() ?? '';
  return slug.replace(/(?:-?otc)?\d+$/i, '').replace(/-+$/, '');
}

async function getTata1mgSitemapQueue(db) {
  const row = await db
    .prepare('SELECT value FROM one_mg_index_state WHERE key = ?')
    .bind('sitemap_queue')
    .first();
  let state;
  try {
    state = row?.value ? JSON.parse(row.value) : undefined;
  } catch {
    state = undefined;
  }

  if (
    state &&
    state.version === 2 &&
    Array.isArray(state.urls) &&
    state.urls.length > 0 &&
    state.urls.every(isTata1mgSitemap) &&
    Number.isInteger(state.nextIndex) &&
    state.nextIndex >= 0 &&
    state.nextIndex < state.urls.length &&
    typeof state.fetchedAt === 'number' &&
    Date.now() - state.fetchedAt < TATA_1MG_INDEX_MAX_AGE_MS
  ) {
    return state;
  }

  const sitemap = await fetchSourceText(
    TATA_1MG_SITEMAP,
    'https://www.1mg.com',
    null,
    0,
    2 * 1024 * 1024,
    false,
    'Tata 1mg'
  );
  const sitemapUrls = extractTata1mgSitemapUrls(sitemap);
  if (sitemapUrls.length === 0 || sitemapUrls.length > TATA_1MG_MAX_SITEMAPS) {
    throw new Error('Tata 1mg sitemap index was empty or exceeded the lookup limit.');
  }

  const nextState = { version: 2, urls: sitemapUrls, nextIndex: 0, fetchedAt: Date.now() };
  await db
    .prepare(
      'INSERT INTO one_mg_index_state (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
    )
    .bind('sitemap_queue', JSON.stringify(nextState))
    .run();
  return nextState;
}

async function saveTata1mgProductUrls(db, sitemapUrl, productUrls) {
  const indexedAt = Date.now();
  const statements = [];
  for (let offset = 0; offset < productUrls.length; offset += 20) {
    const rows = productUrls.slice(offset, offset + 20);
    const placeholders = rows.map(() => '(?, ?, ?, ?)').join(', ');
    const values = rows.flatMap((url) => [
      url,
      normalizeTata1mgSlug(url),
      sitemapUrl,
      indexedAt,
    ]);
    statements.push(
      db
        .prepare(
          `INSERT INTO one_mg_product_urls (url, normalized_slug, sitemap_url, indexed_at) VALUES ${placeholders} ON CONFLICT(url) DO UPDATE SET normalized_slug = excluded.normalized_slug, sitemap_url = excluded.sitemap_url, indexed_at = excluded.indexed_at`
        )
        .bind(...values)
    );
  }

  for (let offset = 0; offset < statements.length; offset += 1000) {
    await db.batch(statements.slice(offset, offset + 1000));
  }
  await db
    .prepare('DELETE FROM one_mg_product_urls WHERE sitemap_url = ? AND indexed_at < ?')
    .bind(sitemapUrl, indexedAt)
    .run();
}

async function indexTata1mgSitemaps(env) {
  if (!env.MEDICINE_DB) {
    throw new Error('The MEDICINE_DB D1 binding is not configured.');
  }

  const db = env.MEDICINE_DB;
  const state = await getTata1mgSitemapQueue(db);
  if (state.completedAt && Date.now() - state.completedAt < TATA_1MG_INDEX_MAX_AGE_MS) {
    return;
  }

  for (let count = 0; count < TATA_1MG_SHARDS_PER_CRON; count += 1) {
    const sitemapUrl = state.urls[state.nextIndex];
    const xml = await fetchSourceText(
      sitemapUrl,
      'https://www.1mg.com',
      null,
      0,
      TATA_1MG_SITEMAP_BYTES,
      false,
      'Tata 1mg'
    );
    await saveTata1mgProductUrls(db, sitemapUrl, extractTata1mgProductUrls(xml));

    state.nextIndex = (state.nextIndex + 1) % state.urls.length;
    if (state.nextIndex === 0) state.completedAt = Date.now();
    await db
      .prepare(
        'INSERT INTO one_mg_index_state (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
      )
      .bind('sitemap_queue', JSON.stringify(state))
      .run();
    if (state.completedAt) break;
  }
}

function findStructuredProduct(value, depth = 0) {
  if (depth > 8 || value === null || typeof value !== 'object') return undefined;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findStructuredProduct(item, depth + 1);
      if (found) return found;
    }
    return undefined;
  }

  const type = Array.isArray(value['@type']) ? value['@type'] : [value['@type']];
  if (type.includes('Drug') || type.includes('Product')) return value;
  return findStructuredProduct(value['@graph'], depth + 1);
}

function structuredName(value) {
  return typeof value === 'string' ? decodeJsonText(value) : undefined;
}

function structuredOrganization(value) {
  if (typeof value === 'string') return decodeJsonText(value);
  return decodeJsonText(value?.legalName ?? value?.name);
}

function tata1mgComposition(product) {
  const activeIngredient = structuredName(product.activeIngredient);
  if (activeIngredient) return activeIngredient;

  const description = typeof product.description === 'string' ? product.description : '';
  const section = description.match(
    /<(?:b|strong)\b[^>]*>\s*(?:key ingredients|composition)\s*:\s*<\/(?:b|strong)>([\s\S]*?)(?=<(?:b|strong)\b[^>]*>\s*(?:key benefits|product specifications|dosage|directions for use|safety information|quick tips|faqs?)\s*:|$)/i
  );
  if (!section) return undefined;

  const composition = section[1]
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
  return composition || undefined;
}

function parseTata1mgProductPage(html, sourceUrl) {
  const scripts = html.matchAll(
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  );
  for (const match of scripts) {
    try {
      const product = findStructuredProduct(JSON.parse(match[1]));
      if (!product) continue;

      const name = structuredName(product.name);
      if (!name) continue;
      const brand = structuredOrganization(product.brand);
      const marketer = structuredOrganization(product.marketer ?? product.manufacturer);
      const prescription = normalizeName(structuredName(product.prescriptionStatus) ?? '');
      const pathIsOtc = new URL(sourceUrl).pathname.startsWith('/otc/');
      const prescriptionStatus = ['prescription', 'prescriptiononly'].includes(prescription)
        ? 'Rx'
        : prescription.includes('otc') || prescription.includes('nonprescription') || pathIsOtc
          ? 'OTC'
          : undefined;
      const strength = Array.isArray(product.availableStrength)
        ? product.availableStrength
            .map((item) =>
              [structuredName(item?.strengthValue), structuredName(item?.strengthUnit)]
                .filter(Boolean)
                .join(' ')
            )
            .filter(Boolean)
            .join(', ')
        : undefined;

      return {
        name,
        composition: tata1mgComposition(product),
        manufacturer: marketer,
        brand,
        dosageForm: structuredName(product.dosageForm),
        strength: strength || structuredName(product.drugUnit),
        prescriptionStatus,
        sourceUrl,
      };
    } catch {
      continue;
    }
  }
  return undefined;
}

export {
  extractTata1mgProductUrls,
  extractTata1mgSitemapUrls,
  isTata1mgProductUrl,
  matchesTata1mgName,
  parseTata1mgProductPage,
};

async function lookupTata1mg(name, env, ctx) {
  if (!env.MEDICINE_DB) {
    return {
      product: null,
      sourceErrors: ['Tata 1mg lookup is not configured yet.'],
    };
  }

  const normalizedName = normalizeName(name);
  if (normalizedName.length < 3) return { product: null, sourceErrors: [] };

  const { results = [] } = await env.MEDICINE_DB
    .prepare(
      'SELECT url FROM one_mg_product_urls WHERE normalized_slug LIKE ? ORDER BY LENGTH(normalized_slug), normalized_slug LIMIT 40'
    )
    .bind(`${normalizedName}%`)
    .all();

  const sourceErrors = [];
  const pageResults = await Promise.allSettled(
    results
      .filter(
        (row) =>
          isTata1mgProductUrl(row.url) &&
          matchesTata1mgName(name, tata1mgSlug(row.url))
      )
      .slice(0, 3)
      .map(async (row) => {
        const html = await fetchSourceText(
          row.url,
          'https://www.1mg.com',
          ctx,
          0,
          TATA_1MG_PRODUCT_BYTES,
          false,
          'Tata 1mg'
        );
        return parseTata1mgProductPage(html, row.url);
      })
  );
  for (const result of pageResults) {
    if (result.status === 'rejected') {
      console.warn('Could not read a Tata 1mg product page.', result.reason);
      sourceErrors.push('A matching Tata 1mg product page could not be read.');
    } else if (
      result.value &&
      matchesTata1mgName(name, result.value.name)
    ) {
      return { product: result.value, sourceErrors };
    }
  }

  if (sourceErrors.length === 0) {
    const stateRow = await env.MEDICINE_DB
      .prepare('SELECT value FROM one_mg_index_state WHERE key = ?')
      .bind('sitemap_queue')
      .first();
    try {
      const state = stateRow?.value ? JSON.parse(stateRow.value) : undefined;
      if (!state?.completedAt) {
        sourceErrors.push('Tata 1mg sitemap index is still being populated.');
      }
    } catch {
      sourceErrors.push('Tata 1mg sitemap index is still being populated.');
    }
  }
  return { product: null, sourceErrors };
}

function matchesProductSlug(name, productUrl) {
  const normalizedName = normalizeName(name);
  if (normalizedName.length < 3) return false;

  const slug = decodeURIComponent(new URL(productUrl).pathname.split('/').pop() ?? '')
    .replace(/-\d+$/, '');
  const slugTokens = slug.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  let prefix = '';
  for (const token of slugTokens) {
    prefix += token;
    if (prefix.length >= normalizedName.length) {
      return prefix === normalizedName;
    }
  }
  return false;
}

function isPrescriptionProductSitemap(value) {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      url.hostname === PHARMEASY_SITEMAP_HOST &&
      /^\/sitemaps\/online-medicine-order\/sitemap-prescription-medicine-\d+\.xml$/.test(
        url.pathname
      )
    );
  } catch {
    return false;
  }
}

async function listProductUrls(name, origin, ctx) {
  const index = await fetchSourceText(
    PHARMEASY_SITEMAP,
    origin,
    ctx,
    12 * 60 * 60,
    2 * 1024 * 1024
  );
  const sitemapUrls = [...index.matchAll(/<loc>(.*?)<\/loc>/gs)]
    .map((match) => match[1].trim())
    .filter(isPrescriptionProductSitemap);

  if (sitemapUrls.length === 0 || sitemapUrls.length > MAX_SITEMAPS) {
    throw new Error('PharmEasy sitemap index was empty or exceeded the lookup limit.');
  }

  const productUrls = new Set();
  const sourceErrors = [];
  for (const sitemapUrl of sitemapUrls) {
    try {
      const xml = await fetchSourceText(
        sitemapUrl,
        origin,
        ctx,
        12 * 60 * 60,
        MAX_SITEMAP_BYTES,
        false
      );
      for (const match of xml.matchAll(/<loc>(.*?)<\/loc>/gs)) {
        const value = match[1].trim();
        try {
          const url = new URL(value);
          if (
            url.protocol === 'https:' &&
            url.hostname === PHARMEASY_SITEMAP_HOST &&
            url.pathname.startsWith('/online-medicine-order/') &&
            matchesProductSlug(name, value)
          ) {
            productUrls.add(url.href);
          }
        } catch {
          continue;
        }
      }
      if (productUrls.size > 0) break;
    } catch (error) {
      console.warn('Could not read a PharmEasy product sitemap.', error);
      sourceErrors.push('One or more PharmEasy product indexes could not be checked.');
    }
  }

  const sortedUrls = [...productUrls].sort((left, right) => left.length - right.length);
  return {
    productUrls: sortedUrls.slice(0, 5),
    sourceErrors: [...new Set(sourceErrors)],
  };
}

function decodeJsonText(value) {
  return typeof value === 'string'
    ? value
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .trim()
    : undefined;
}

function findDrug(value, depth = 0) {
  if (depth > 8 || value === null || typeof value !== 'object') return undefined;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findDrug(item, depth + 1);
      if (found) return found;
    }
    return undefined;
  }

  const type = Array.isArray(value['@type']) ? value['@type'] : [value['@type']];
  if (type.includes('Drug')) return value;
  return findDrug(value['@graph'], depth + 1);
}

function parseDrugPage(html, sourceUrl) {
  const scripts = html.matchAll(
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  );
  for (const match of scripts) {
    try {
      const drug = findDrug(JSON.parse(match[1]));
      if (!drug) continue;

      const manufacturerValue = drug.manufacturer;
      const manufacturer =
        typeof manufacturerValue === 'string'
          ? manufacturerValue
          : decodeJsonText(manufacturerValue?.legalName ?? manufacturerValue?.name);
      const prescription = decodeJsonText(drug.prescriptionStatus);
      const prescriptionStatus = prescription?.includes('PrescriptionOnly')
        ? 'Rx'
        : prescription?.includes('OTC')
          ? 'OTC'
          : undefined;

      return {
        name: decodeJsonText(drug.name),
        composition:
          decodeJsonText(drug.activeIngredient) ?? decodeJsonText(drug.drugUnit),
        manufacturer,
        dosageForm: decodeJsonText(drug.dosageForm),
        strength: decodeJsonText(drug.availableStrength?.strengthValue),
        prescriptionStatus,
        sourceUrl,
      };
    } catch {
      continue;
    }
  }
  return undefined;
}

async function lookupPharmEasy(name, origin, ctx) {
  const { productUrls, sourceErrors } = await listProductUrls(name, origin, ctx);
  for (const sourceUrl of productUrls) {
    try {
      const html = await fetchSourceText(
        sourceUrl,
        origin,
        ctx,
        6 * 60 * 60,
        MAX_PRODUCT_BYTES
      );
      const product = parseDrugPage(html, sourceUrl);
      if (product?.name && product.composition) {
        return { product, sourceErrors };
      }
    } catch (error) {
      console.warn('Could not read a PharmEasy product page.', error);
      sourceErrors.push('A matching PharmEasy product page could not be read.');
    }
  }
  return { product: null, sourceErrors };
}

async function lookupCachedPharmEasy(name, origin, ctx) {
  const cacheKey = cacheKeyFor(origin, `lookup:${normalizeName(name)}`);
  const cache = caches.default;
  const cached = await cache.match(cacheKey);
  if (cached) return cached.json();

  const lookupKey = normalizeName(name);
  const pending = inFlightLookups.get(lookupKey);
  if (pending) return pending;

  const lookup = lookupPharmEasy(name, origin, ctx);
  inFlightLookups.set(lookupKey, lookup);
  try {
    const result = await lookup;
    const cachedResponse = new Response(JSON.stringify(result), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': `public, max-age=${result.product ? 12 * 60 * 60 : 60 * 60}`,
      },
    });
    ctx.waitUntil(
      cache.put(cacheKey, cachedResponse).catch((error) => {
        console.warn('Could not cache a PharmEasy lookup result.', error);
      })
    );
    return result;
  } finally {
    inFlightLookups.delete(lookupKey);
  }
}

async function lookupCachedSources(
  name,
  includePharmEasy,
  includeTata1mg,
  origin,
  env,
  ctx
) {
  const cacheKey = cacheKeyFor(
    origin,
    `lookup:v3:${normalizeName(name)}:${includePharmEasy ? 'pharmeasy' : 'no-pharmeasy'}:${includeTata1mg ? '1mg' : 'no-1mg'}`
  );
  const cache = caches.default;
  const cached = await cache.match(cacheKey);
  if (cached) return cached.json();

  const lookupKey = `${normalizeName(name)}:${includePharmEasy}:${includeTata1mg}`;
  const pending = inFlightLookups.get(lookupKey);
  if (pending) return pending;

  const lookup = (async () => {
    const [pharmEasyOutcome, tata1mgOutcome] = await Promise.allSettled([
      includePharmEasy
        ? lookupCachedPharmEasy(name, origin, ctx)
        : Promise.resolve({ product: null, sourceErrors: [] }),
      includeTata1mg
        ? lookupTata1mg(name, env, ctx)
        : Promise.resolve({ product: null, sourceErrors: [] }),
    ]);
    const pharmEasyResult =
      pharmEasyOutcome.status === 'fulfilled'
        ? pharmEasyOutcome.value
        : { product: null, sourceErrors: ['PharmEasy lookup is temporarily unavailable.'] };
    const tata1mgResult =
      tata1mgOutcome.status === 'fulfilled'
        ? tata1mgOutcome.value
        : { product: null, sourceErrors: ['Tata 1mg lookup is temporarily unavailable.'] };
    if (pharmEasyOutcome.status === 'rejected') {
      console.warn('PharmEasy lookup failed.', pharmEasyOutcome.reason);
    }
    if (tata1mgOutcome.status === 'rejected') {
      console.warn('Tata 1mg lookup failed.', tata1mgOutcome.reason);
    }
    return {
      product: pharmEasyResult.product,
      tata1mg: tata1mgResult.product,
      sourceErrors: [...pharmEasyResult.sourceErrors, ...tata1mgResult.sourceErrors],
    };
  })();
  inFlightLookups.set(lookupKey, lookup);
  try {
    const result = await lookup;
    const indexWarming = result.sourceErrors.some((error) =>
      error.includes('sitemap index is still being populated')
    );
    const cachedResponse = new Response(JSON.stringify(result), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': `public, max-age=${
          indexWarming ? 30 : result.product || result.tata1mg ? 6 * 60 * 60 : 60 * 60
        }`,
      },
    });
    ctx.waitUntil(
      cache.put(cacheKey, cachedResponse).catch((error) => {
        console.warn('Could not cache a medicine source lookup result.', error);
      })
    );
    return result;
  } finally {
    inFlightLookups.delete(lookupKey);
  }
}

export default {
  async scheduled(_controller, env) {
    try {
      await indexTata1mgSitemaps(env);
    } catch (error) {
      console.error('Tata 1mg sitemap indexing failed.', error);
    }
  },

  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin');
    if (origin && !allowedOrigins(env).includes(origin)) {
      return jsonResponse(request, env, { error: 'Origin is not allowed.' }, 403);
    }

    if (request.method === 'OPTIONS') {
      const headers = new Headers({
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
        Vary: 'Origin',
      });
      if (origin) headers.set('Access-Control-Allow-Origin', origin);
      return new Response(null, { status: 204, headers });
    }

    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/health') {
      return jsonResponse(request, env, {
        ok: true,
        tata1mgIndexConfigured: Boolean(env.MEDICINE_DB),
      });
    }
    if (request.method !== 'GET' || url.pathname !== '/lookup') {
      return jsonResponse(request, env, { error: 'Not found.' }, 404);
    }

    const name = url.searchParams.get('name')?.trim() ?? '';
    if (!name || name.length > 80 || !/^[\p{L}\p{N}\s._+-]+$/u.test(name)) {
      return jsonResponse(request, env, { error: 'Provide a valid medicine name.' }, 400);
    }

    try {
      const includePharmEasy = url.searchParams.get('pharmeasy') !== 'false';
      const includeTata1mg = url.searchParams.get('tata1mg') !== 'false';
      const result = await lookupCachedSources(
        name,
        includePharmEasy,
        includeTata1mg,
        new URL(request.url).origin,
        env,
        ctx
      );
      return jsonResponse(request, env, result);
    } catch (error) {
      console.error('Online medicine lookup failed.', error);
      return jsonResponse(
        request,
        env,
        {
          product: null,
          tata1mg: null,
          sourceErrors: ['Online medicine lookup is temporarily unavailable.'],
        }
      );
    }
  },
};
