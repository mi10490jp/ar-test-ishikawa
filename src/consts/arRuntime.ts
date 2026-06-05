export const AR_RUNTIMES = ['xr8', 'zappar'] as const;

export type ArRuntime = (typeof AR_RUNTIMES)[number];

const DEFAULT_AR_RUNTIME: ArRuntime = 'xr8';

function normalizeRuntime(
  value: string | null | undefined,
): ArRuntime | undefined {
  if (value == null) return undefined;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'xr8' || normalized === 'zappar') {
    return normalized;
  }

  return undefined;
}

export function resolveArRuntime(queryRuntime?: string | null): ArRuntime {
  const fromQuery = normalizeRuntime(queryRuntime);
  if (fromQuery != null) return fromQuery;

  const fromEnv = normalizeRuntime(process.env.NEXT_PUBLIC_AR_RUNTIME);
  if (fromEnv != null) return fromEnv;

  return DEFAULT_AR_RUNTIME;
}
