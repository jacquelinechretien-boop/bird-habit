import taxonomyData from '@/assets/data/ebird-taxonomy.json';

export type TaxonomyEntry = {
  speciesCode: string;
  comName: string;
  sciName: string;
};

const taxonomy = taxonomyData as TaxonomyEntry[];
const taxonomyByCode = new Map(taxonomy.map((entry) => [entry.speciesCode, entry]));

export function getTaxonomyEntry(speciesCode: string): TaxonomyEntry | null {
  return taxonomyByCode.get(speciesCode) ?? null;
}

/** Common-name substring search over the bundled eBird taxonomy (~11k species), ranked startsWith-first. */
export function searchTaxonomy(query: string, limit = 20): TaxonomyEntry[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [];

  const startsWith: TaxonomyEntry[] = [];
  const includes: TaxonomyEntry[] = [];

  for (const entry of taxonomy) {
    const name = entry.comName.toLowerCase();
    if (name.startsWith(trimmed)) {
      startsWith.push(entry);
    } else if (name.includes(trimmed)) {
      includes.push(entry);
    }
  }

  return [...startsWith, ...includes].slice(0, limit);
}
