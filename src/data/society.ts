// Society catalog data layer — D1 port of the Go repo's society_store.go +
// society.go. The catalog is small, so (matching the Go Store) we load all
// published societies and filter/search/sort in TS rather than in SQL.

import { normalize, scoreTier, MatchTier } from "../lib/fuzzy";
import { normalisePendingKey } from "./pending";

export type Society = {
  id: string;
  slug: string;
  name: string;
  locality: string;
  builder: string;
  yearBuiltFrom: number | null;
  yearBuiltTo: number | null;
  totalUnits: number | null;
  description: string;
  aliases: string[];
  // Rental signals — optional; null-tolerant for "limited data" societies.
  medianRent2BHK: number | null;
  range2BHKLow: number | null;
  range2BHKHigh: number | null;
  medianRent3BHK: number | null;
  range3BHKLow: number | null;
  range3BHKHigh: number | null;
  reportCount: number | null;
  lastUpdated: string | null; // ISO-8601 text from D1
  // "self-reported" | "partially verified" | "verified source" | "limited data" | ""
  confidenceLabel: string;
  // "2BHK" | "3BHK" | "" — which BHK surfaces on the home-page card.
  featuredBHK: string;
  // "seed" (indicative bootstrap) | "estimated" (listings) | "resident" (real reports).
  provenance: string;
};

// Provenance ⇒ honest label + explainer. Used by views; see how-it-works.
export const PROVENANCE_LABEL: Record<string, string> = {
  seed: "Indicative",
  estimated: "Estimated",
  resident: "Resident-reported",
};

type SocietyRow = {
  id: string;
  slug: string;
  name: string;
  locality: string;
  builder: string;
  year_built_from: number | null;
  year_built_to: number | null;
  total_units: number | null;
  description: string;
  median_rent_2bhk: number | null;
  range_2bhk_low: number | null;
  range_2bhk_high: number | null;
  median_rent_3bhk: number | null;
  range_3bhk_low: number | null;
  range_3bhk_high: number | null;
  report_count: number | null;
  last_updated: string | null;
  confidence_label: string;
  featured_bhk: string;
  provenance: string;
  aliases_json: string | null;
};

const SELECT_COLS = `
  s.id, s.slug, s.name, s.locality, s.builder, s.year_built_from, s.year_built_to,
  s.total_units, s.description, s.median_rent_2bhk, s.range_2bhk_low, s.range_2bhk_high,
  s.median_rent_3bhk, s.range_3bhk_low, s.range_3bhk_high, s.report_count, s.last_updated,
  s.confidence_label, s.featured_bhk, s.provenance,
  (SELECT json_group_array(alias) FROM society_aliases WHERE society_id = s.id) AS aliases_json
`;

function rowToSociety(r: SocietyRow): Society {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    locality: r.locality,
    builder: r.builder,
    yearBuiltFrom: r.year_built_from,
    yearBuiltTo: r.year_built_to,
    totalUnits: r.total_units,
    description: r.description,
    aliases: r.aliases_json ? (JSON.parse(r.aliases_json) as string[]) : [],
    medianRent2BHK: r.median_rent_2bhk,
    range2BHKLow: r.range_2bhk_low,
    range2BHKHigh: r.range_2bhk_high,
    medianRent3BHK: r.median_rent_3bhk,
    range3BHKLow: r.range_3bhk_low,
    range3BHKHigh: r.range_3bhk_high,
    reportCount: r.report_count,
    lastUpdated: r.last_updated,
    confidenceLabel: r.confidence_label,
    featuredBHK: r.featured_bhk,
    provenance: r.provenance,
  };
}

// loadPublished returns published societies (oldest first). categoryAOnly
// restricts to societies whose builder is tier 'A' (homepage featured strip);
// search + full catalog pass false so every builder stays discoverable.
async function loadPublished(db: D1Database, categoryAOnly: boolean): Promise<Society[]> {
  const filter = categoryAOnly
    ? ` AND EXISTS (SELECT 1 FROM builders b WHERE b.id = s.builder_id AND b.tier = 'A')`
    : "";
  const { results } = await db
    .prepare(`SELECT ${SELECT_COLS} FROM societies s WHERE s.status = 'published'${filter} ORDER BY s.rowid`)
    .all<SocietyRow>();
  return results.map(rowToSociety);
}

// listAll returns every published society, oldest first (insertion order).
export function listAll(db: D1Database): Promise<Society[]> {
  return loadPublished(db, false);
}

// countPublished returns the number of published societies (dashboard stat),
// optionally scoped to a locality (for the browse-page area filter + paging).
export async function countPublished(db: D1Database, area = ""): Promise<number> {
  const stmt = area
    ? db.prepare(`SELECT count(*) AS n FROM societies WHERE status='published' AND locality = ?`).bind(area)
    : db.prepare(`SELECT count(*) AS n FROM societies WHERE status='published'`);
  const r = await stmt.first<{ n: number }>();
  return r?.n ?? 0;
}

// listLocalities returns the distinct published-society localities with counts,
// most-populated first — powers the /societies area filter chips.
export async function listLocalities(db: D1Database): Promise<{ locality: string; count: number }[]> {
  const { results } = await db
    .prepare(
      `SELECT locality, COUNT(*) AS count FROM societies
        WHERE status='published' AND locality <> ''
        GROUP BY locality ORDER BY count DESC, locality ASC`,
    )
    .all<{ locality: string; count: number }>();
  return results;
}

// publishedSlugs returns every published society slug (merge-target dropdown).
export async function publishedSlugs(db: D1Database): Promise<string[]> {
  const { results } = await db
    .prepare(`SELECT slug FROM societies WHERE status='published' ORDER BY slug`)
    .all<{ slug: string }>();
  return results.map((r) => r.slug);
}

// getBySlug returns the published society for slug, or null if none.
export async function getBySlug(db: D1Database, slug: string): Promise<Society | null> {
  const row = await db
    .prepare(`SELECT ${SELECT_COLS} FROM societies s WHERE s.slug = ? AND s.status = 'published'`)
    .bind(slug)
    .first<SocietyRow>();
  return row ? rowToSociety(row) : null;
}

// findCanonicalByTypedName resolves an exact typed society name (or alias)
// back to a published canonical row, ignoring case/punctuation/extra spaces.
// This is the server-side backstop for contributors/bots that type a known
// society but fail to click the autocomplete row, so we do not create a bogus
// pending-society queue item for an already-canonical name.
export async function findCanonicalByTypedName(db: D1Database, typedName: string): Promise<Society | null> {
  const key = normalisePendingKey(normalize(typedName));
  if (key === "") return null;

  const byName = await db
    .prepare(
      `SELECT ${SELECT_COLS}
         FROM societies s
        WHERE s.status = 'published'
          AND lower(trim(s.name)) = ?
        LIMIT 1`,
    )
    .bind(key)
    .first<SocietyRow>();
  if (byName) return rowToSociety(byName);

  const byAlias = await db
    .prepare(
      `SELECT ${SELECT_COLS}
         FROM societies s
         JOIN society_aliases a ON a.society_id = s.id
        WHERE s.status = 'published'
          AND lower(trim(a.alias)) = ?
        LIMIT 1`,
    )
    .bind(key)
    .first<SocietyRow>();
  return byAlias ? rowToSociety(byAlias) : null;
}

// societyScore returns the best MatchTier for a normalized query against all
// searchable fields of a society: name, aliases, locality, and builder.
// Fields are weighted by priority: name/aliases > locality > builder.
// Returns MatchTier.None when nothing matches.
function societyScore(soc: Society, normQuery: string): MatchTier {
  // Candidates: name, each alias, locality, builder — all pre-normalized.
  const candidates: string[] = [
    normalize(soc.name),
    ...soc.aliases.map(normalize),
    normalize(soc.locality),
    normalize(soc.builder),
  ];

  let best: MatchTier = MatchTier.None;
  for (const candidate of candidates) {
    const tier = scoreTier(normQuery, candidate);
    if (tier > best) best = tier;
    if (best === MatchTier.Exact) break; // can't do better
  }
  return best;
}

// search returns up to 10 published societies matching the query,
// ranked by match quality (exact/prefix > substring > fuzzy). Extends match
// surface to name, aliases, locality, and builder. Spelling-tolerant via
// trigram Dice coefficient and Levenshtein edit distance. Empty query → [].
export async function search(db: D1Database, query: string): Promise<Society[]> {
  const normQuery = normalize(query);
  if (normQuery === "") return [];

  const all = await listAll(db);

  type Scored = { soc: Society; tier: MatchTier };
  const scored: Scored[] = [];

  for (const soc of all) {
    const tier = societyScore(soc, normQuery);
    if (tier > MatchTier.None) {
      scored.push({ soc, tier });
    }
  }

  // Sort descending by tier (higher = better match), preserve input order on ties.
  scored.sort((a, b) => b.tier - a.tier);

  return scored.slice(0, 10).map((s) => s.soc);
}

// sortByReportCountDesc — nulls last; stable so equal counts keep input order.
function sortByReportCountDesc(list: Society[]): void {
  list.sort((a, b) => {
    const x = a.reportCount;
    const y = b.reportCount;
    if (x == null && y == null) return 0;
    if (x == null) return 1;
    if (y == null) return -1;
    return y - x;
  });
}

// filterFeatured is listFeatured with optional locality + featured-BHK
// constraints. Empty area or bhk means no filter on that dimension. The
// featured strip only shows Category-A-builder societies (others stay
// searchable via /search, just not featured on the homepage).
export async function filterFeatured(
  db: D1Database,
  area: string,
  bhk: string,
  limit: number,
): Promise<Society[]> {
  if (limit <= 0) return [];
  const all = await loadPublished(db, true);
  const areaNeedle = area.trim().toLowerCase();
  const bhkNeedle = bhk.trim();
  const out = all.filter((soc) => {
    if (areaNeedle !== "" && soc.locality.toLowerCase() !== areaNeedle) return false;
    if (bhkNeedle !== "" && soc.featuredBHK !== bhkNeedle) return false;
    return true;
  });
  sortByReportCountDesc(out);
  return out.slice(0, limit);
}

// listFeatured returns up to limit published societies, most-reported first.
export function listFeatured(db: D1Database, limit: number): Promise<Society[]> {
  return filterFeatured(db, "", "", limit);
}

// PAGE_SIZE is the number of society cards returned per paginated request for
// the /societies browse grid. Kept as a named constant so the route and view
// share a single source of truth.
export const PAGE_SIZE = 24;

// listPublishedPage returns one page of published societies in the same
// sort order as the /societies index: most-reported first (NULLs last),
// then alphabetically by name within the same report count. This is a
// stable keyset-friendly sort because (report_count DESC NULLS LAST, name ASC)
// never ties across rows (name is unique per slug). The caller passes an
// integer offset; the route validates it is a non-negative multiple of
// PAGE_SIZE.
//
// Returns { societies, hasMore } so the view knows whether to render a
// "Load more" trigger or not.
export async function listPublishedPage(
  db: D1Database,
  offset: number,
  area = "",
): Promise<{ societies: Society[]; hasMore: boolean }> {
  // Fetch one extra row so we can detect a next page without a separate
  // COUNT(*) query.
  const fetchLimit = PAGE_SIZE + 1;
  const filter = area ? " AND s.locality = ?" : "";
  const binds: unknown[] = area ? [area, fetchLimit, offset] : [fetchLimit, offset];
  const { results } = await db
    .prepare(
      `SELECT ${SELECT_COLS}
       FROM societies s
       WHERE s.status = 'published'${filter}
       ORDER BY COALESCE(s.report_count, -1) DESC, s.name ASC
       LIMIT ? OFFSET ?`,
    )
    .bind(...binds)
    .all<SocietyRow>();
  const hasMore = results.length > PAGE_SIZE;
  const societies = results.slice(0, PAGE_SIZE).map(rowToSociety);
  return { societies, hasMore };
}

// societyRentMeta returns representative maintenance + deposit for a society
// from its rent_observations (the most-evidenced row), to populate the estimate
// detail page for non-curated societies. Nulls when there are no observations.
export async function societyRentMeta(
  db: D1Database,
  slug: string,
): Promise<{ maintenance: number | null; depositMonths: number | null }> {
  const row = await db
    .prepare(
      `SELECT maintenance_monthly AS m, deposit_months AS d
         FROM rent_observations
        WHERE society_slug = ?
        ORDER BY (maintenance_monthly IS NOT NULL) DESC, listings_basis DESC
        LIMIT 1`,
    )
    .bind(slug)
    .first<{ m: number | null; d: number | null }>();
  return { maintenance: row?.m ?? null, depositMonths: row?.d ?? null };
}
