import { Imports1795610000000 } from './1795610000000-Imports.js';
import { SavedComparisons1795520000000 } from './1795520000000-SavedComparisons.js';
import { ModelSuggestions1791940953316 } from './1791940953316-ModelSuggestions.js';
import type { MigrationInterface } from 'typeorm';
import { CatalogSchema1791940953315 } from './1791940953315-CatalogSchema.js';
import { Users1795687314709 } from './1795687314709-Users.js';
import { Votes1795688000000 } from './1795688000000-Votes.js';
import { Comments1795690000000 } from './1795690000000-Comments.js';

// Listed explicitly so that the same list works with tsx (sources) and node (build).
export const migrations: (new () => MigrationInterface)[] = [
  CatalogSchema1791940953315,
  ModelSuggestions1791940953316,
  SavedComparisons1795520000000,
  Imports1795610000000,
  Users1795687314709,
  Votes1795688000000,
  Comments1795690000000,
];
