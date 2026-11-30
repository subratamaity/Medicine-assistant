CREATE TABLE IF NOT EXISTS one_mg_index_state (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS one_mg_product_urls (
  url TEXT PRIMARY KEY,
  normalized_slug TEXT NOT NULL,
  sitemap_url TEXT NOT NULL,
  indexed_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS one_mg_product_slug_idx
  ON one_mg_product_urls (normalized_slug);
