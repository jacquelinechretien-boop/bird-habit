import type { Species } from '@/db';

function capitalize(value: string): string {
  return value[0].toUpperCase() + value.slice(1);
}

export function formatSpeciesLabel(species: Pick<Species, 'common_name' | 'sex'>): string {
  if (!species.sex) return species.common_name;
  return `${species.common_name} (${capitalize(species.sex)})`;
}
