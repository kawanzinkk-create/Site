import type { FranchiseBible } from '../types';

export const CURRENT_BIBLE_SCHEMA_VERSION = 2;

export interface HydratedProjectMeta {
  id: string;
  schemaVersion: number;
  migrated: boolean;
}

/**
 * Explicit, non-destructive hydration policy:
 * - Persisted user data ALWAYS has precedence over initial seeds.
 * - Seeds only create a franchise when no persisted record exists for that ID,
 *   or backfill strictly `undefined` schema-v2 fields without touching saved values.
 * - Never performs blind spread overrides of world, characters, episodes, or canon blocks.
 */
export function migrateAndHydrateProjects(
  savedProjects: FranchiseBible[] | null | undefined,
  seeds: FranchiseBible[]
): { projects: FranchiseBible[]; migrationsApplied: HydratedProjectMeta[] } {
  if (!Array.isArray(savedProjects) || savedProjects.length === 0) {
    return {
      projects: seeds.map((seed) => ({
        ...seed,
        schemaVersion: CURRENT_BIBLE_SCHEMA_VERSION,
      })) as Array<FranchiseBible & { schemaVersion?: number }> as FranchiseBible[],
      migrationsApplied: [],
    };
  }

  const seedById = new Map(seeds.map((s) => [s.id, s]));
  const migrationsApplied: HydratedProjectMeta[] = [];

  const hydrated = savedProjects.map((persisted) => {
    const seed = seedById.get(persisted.id);
    const prevVersion = (persisted as FranchiseBible & { schemaVersion?: number }).schemaVersion ?? 1;
    const needsMigration = prevVersion < CURRENT_BIBLE_SCHEMA_VERSION;

    if (!seed) {
      if (needsMigration) {
        migrationsApplied.push({
          id: persisted.id,
          schemaVersion: CURRENT_BIBLE_SCHEMA_VERSION,
          migrated: true,
        });
      }
      return {
        ...persisted,
        schemaVersion: CURRENT_BIBLE_SCHEMA_VERSION,
      } as FranchiseBible;
    }

    // Only fill strictly missing (undefined) top-level sections; never overwrite saved data.
    const merged: FranchiseBible & { schemaVersion?: number } = {
      ...persisted,
      schemaVersion: CURRENT_BIBLE_SCHEMA_VERSION,
      logline: persisted.logline !== undefined ? persisted.logline : seed.logline,
      diferencialAntiGenerico:
        persisted.diferencialAntiGenerico !== undefined
          ? persisted.diferencialAntiGenerico
          : seed.diferencialAntiGenerico,
      pontosCegosPreenchidos:
        persisted.pontosCegosPreenchidos !== undefined
          ? persisted.pontosCegosPreenchidos
          : seed.pontosCegosPreenchidos,
      mundo: persisted.mundo !== undefined ? persisted.mundo : seed.mundo,
      personagens: persisted.personagens !== undefined ? persisted.personagens : seed.personagens,
      trajes: persisted.trajes !== undefined ? persisted.trajes : seed.trajes,
      cores: persisted.cores !== undefined ? persisted.cores : seed.cores,
      episodios: persisted.episodios !== undefined ? persisted.episodios : seed.episodios,
      som: persisted.som !== undefined ? persisted.som : seed.som,
      prompts: persisted.prompts !== undefined ? persisted.prompts : seed.prompts,
      cronica: persisted.cronica !== undefined ? persisted.cronica : seed.cronica,
      canonBloco1: persisted.canonBloco1 !== undefined ? persisted.canonBloco1 : seed.canonBloco1,
      canonBloco2: persisted.canonBloco2 !== undefined ? persisted.canonBloco2 : seed.canonBloco2,
    };

    if (needsMigration) {
      migrationsApplied.push({
        id: persisted.id,
        schemaVersion: CURRENT_BIBLE_SCHEMA_VERSION,
        migrated: true,
      });
    }

    return merged;
  });

  // Add missing seeds only if the user does not already have them
  const existingIds = new Set(hydrated.map((p) => p.id));
  const missingSeeds = seeds
    .filter((seed) => !existingIds.has(seed.id))
    .map((seed) => ({ ...seed, schemaVersion: CURRENT_BIBLE_SCHEMA_VERSION }));

  return {
    projects: [...hydrated, ...missingSeeds],
    migrationsApplied,
  };
}
