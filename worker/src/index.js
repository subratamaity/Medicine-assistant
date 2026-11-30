const PHARMEASY_SITEMAP =
  'https://pharmeasy.in/sitemaps/sitemap-prescription-medicines.xml';
const PHARMEASY_SITEMAP_HOST = 'pharmeasy.in';
const MAX_SITEMAPS = 40;
const MAX_SITEMAP_BYTES = 8 * 1024 * 1024;
const MAX_PRODUCT_BYTES = 2 * 1024 * 1024;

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

async function fetchSourceText(sourceUrl, origin, ctx, ttlSeconds, maxBytes) {
  const cache = caches.default;
  const cacheKey = cacheKeyFor(origin, sourceUrl);
  const cached = await cache.match(cacheKey);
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
      throw new Error(`PharmEasy returned HTTP ${response.status}.`);
    }
    text = await readLimitedText(response, maxBytes);
  } finally {
    clearTimeout(timeout);
  }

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
  return text;
}

function normalizeName(value) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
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
  let nextIndex = 0;
  const workers = Array.from({ length: 4 }, async () => {
    while (nextIndex < sitemapUrls.length) {
      const currentIndex = nextIndex++;
      try {
        const xml = await fetchSourceText(
          sitemapUrls[currentIndex],
          origin,
          ctx,
          12 * 60 * 60,
          MAX_SITEMAP_BYTES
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
      } catch (error) {
        console.warn('Could not read a PharmEasy product sitemap.', error);
        sourceErrors.push('One or more PharmEasy product indexes could not be checked.');
      }
    }
  });
  await Promise.all(workers);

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

export default {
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
      return jsonResponse(request, env, { ok: true });
    }
    if (request.method !== 'GET' || url.pathname !== '/lookup') {
      return jsonResponse(request, env, { error: 'Not found.' }, 404);
    }

    const name = url.searchParams.get('name')?.trim() ?? '';
    if (!name || name.length > 80 || !/^[\p{L}\p{N}\s._+-]+$/u.test(name)) {
      return jsonResponse(request, env, { error: 'Provide a valid medicine name.' }, 400);
    }

    try {
      const result = await lookupCachedPharmEasy(name, new URL(request.url).origin, ctx);
      return jsonResponse(request, env, result);
    } catch (error) {
      console.error('PharmEasy lookup failed.', error);
      return jsonResponse(
        request,
        env,
        {
          product: null,
          sourceErrors: ['PharmEasy lookup is temporarily unavailable.'],
        }
      );
    }
  },
};
