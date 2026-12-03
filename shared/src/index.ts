// Types only: this package is never executed, so the backend build does not depend on it at runtime.

export interface HealthResponse {
  status: 'ok';
}

export interface ErrorResponse {
  error: string;
}

export type UserRole = 'USER' | 'ADMIN';

export interface AuthUser {
  id: number;
  email: string;
  username: string;
  role: UserRole;
}

export interface ModelSummary {
  name: string;
  slug: string;
}

export interface LabDetail {
  id: number;
  name: string;
  logoUrl: string | null;
}

export interface LabSummary extends LabDetail {
  models: ModelSummary[];
}

export interface LabInput {
  name: string;
}

export interface LabsResponse {
  labs: LabSummary[];
}

export interface CatalogModel {
  name: string;
  slug: string;
  lab: string;
  /** ISO 8601 date (YYYY-MM-DD), or null when unknown. */
  releaseDate: string | null;
}

export interface NewModelInput {
  name: string;
  slug: string;
  lab: string;
  releaseDate?: string | null;
}

export interface BenchmarkResult {
  benchmark: string;
  value: number;
  source: { name: string; url: string };
  /** ISO 8601 date-time of the import that produced this value. */
  fetchedAt: string;
}

export interface ModelDetail {
  name: string;
  slug: string;
  /** ISO 8601 date (YYYY-MM-DD), or null when unknown. */
  releaseDate: string | null;
  lab: { name: string; logoUrl: string | null };
  // Written by the ranking computation only: null until it exists, never a placeholder.
  benchmarkScore: number | null;
  benchmarkRank: number | null;
  communityScore: number | null;
  communityRank: number | null;
  benchmarks: BenchmarkResult[];
}
