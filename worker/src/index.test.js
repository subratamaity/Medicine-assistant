import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractTata1mgProductUrls,
  extractTata1mgSitemapUrls,
  matchesTata1mgName,
  parseTata1mgProductPage,
} from './index.js';

test('only accepts 1mg drug and OTC sitemap shards', () => {
  const xml = `
    <sitemap><loc>https://www.1mg.com/sitemap_drugs_1.xml</loc></sitemap>
    <sitemap><loc>https://www.1mg.com/sitemap_otc_2.xml</loc></sitemap>
    <sitemap><loc>https://attacker.example/sitemap_drugs_3.xml</loc></sitemap>
    <sitemap><loc>https://www.1mg.com/search.xml</loc></sitemap>
  `;

  assert.deepEqual(extractTata1mgSitemapUrls(xml), [
    'https://www.1mg.com/sitemap_otc_2.xml',
    'https://www.1mg.com/sitemap_drugs_1.xml',
  ]);
});

test('extracts only sitemap-listed 1mg product URLs', () => {
  const xml = `
    <url><loc>https://www.1mg.com/drugs/pandave-d-tablet-659083</loc></url>
    <url><loc>https://www.1mg.com/otc/folcovit-distab-otc12345</loc></url>
    <url><loc>https://www.1mg.com/search?name=medicine</loc></url>
    <url><loc>https://onemg.gumlet.io/medicine-image.jpg</loc></url>
    <url><loc>http://www.1mg.com/drugs/insecure-123</loc></url>
  `;

  assert.deepEqual(extractTata1mgProductUrls(xml), [
    'https://www.1mg.com/drugs/pandave-d-tablet-659083',
    'https://www.1mg.com/otc/folcovit-distab-otc12345',
  ]);
});

test('matches punctuation variants without confusing a longer brand name', () => {
  assert.equal(matchesTata1mgName('PAN D', 'pan-d-capsule'), true);
  assert.equal(matchesTata1mgName('PAND', 'pan-d-capsule'), true);
  assert.equal(matchesTata1mgName('PAN-D', 'pandave-d-tablet'), false);
});

test('parses medicine facts from Drug schema without returning editorial description', () => {
  const html = `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org/',
    '@type': 'Drug',
    name: 'Pandave-D Tablet',
    activeIngredient: 'Domperidone+Pantoprazole',
    manufacturer: { '@type': 'Organization', legalName: 'Suave Healthcare Pvt Ltd' },
    prescriptionStatus: 'prescription',
    availableStrength: [{ strengthValue: '10', strengthUnit: 'mg+40mg' }],
    description: 'Editorial text must not be copied into the app.',
  })}</script>`;

  const product = parseTata1mgProductPage(
    html,
    'https://www.1mg.com/drugs/pandave-d-tablet-659083'
  );

  assert.deepEqual(product, {
    name: 'Pandave-D Tablet',
    composition: 'Domperidone+Pantoprazole',
    manufacturer: 'Suave Healthcare Pvt Ltd',
    brand: undefined,
    dosageForm: undefined,
    strength: '10 mg+40mg',
    prescriptionStatus: 'Rx',
    sourceUrl: 'https://www.1mg.com/drugs/pandave-d-tablet-659083',
  });
  assert.equal('description' in product, false);
});

test('parses OTC product identity without copying its description', () => {
  const html = `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: 'Folcovit Distab',
    brand: 'Folcovit',
    marketer: { '@type': 'Organization', name: 'Example Laboratories' },
    description: 'Editorial ingredients and health claims must not be copied.',
  })}</script>`;

  const product = parseTata1mgProductPage(
    html,
    'https://www.1mg.com/otc/folcovit-distab-otc12345'
  );

  assert.equal(product.name, 'Folcovit Distab');
  assert.equal(product.brand, 'Folcovit');
  assert.equal(product.manufacturer, 'Example Laboratories');
  assert.equal(product.prescriptionStatus, 'OTC');
  assert.equal(product.composition, undefined);
  assert.equal('description' in product, false);
});

test('extracts only the factual ingredient list from an OTC description', () => {
  const html = `<script type="application/ld+json">${JSON.stringify({
    '@type': 'Product',
    name: 'Folcovit Distab',
    description:
      '<b>Key Ingredients:</b> Lactoferrin 10 mg, Folic acid 1.5 mg <b>Key Benefits:</b> Editorial claims must not be copied. <b>Dosage:</b> Ignore dosage.',
  })}</script>`;

  const product = parseTata1mgProductPage(
    html,
    'https://www.1mg.com/otc/folcovit-distab-otc551048'
  );

  assert.equal(product.composition, 'Lactoferrin 10 mg, Folic acid 1.5 mg');
  assert.equal('description' in product, false);
});
