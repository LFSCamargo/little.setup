import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface ResolveOptions {
  env?: Record<string, string | undefined>;
  from?: string;
  exists?: (path: string) => boolean;
}

/**
 * Finds the little-engine binary: $LITTLE_ENGINE_BIN, then target/{release,debug}
 * of the nearest Cargo workspace above this file, then PATH.
 */
export function resolveEngine(opts: ResolveOptions = {}): string {
  const env = opts.env ?? process.env;
  const exists = opts.exists ?? existsSync;
  if (env.LITTLE_ENGINE_BIN) return env.LITTLE_ENGINE_BIN;
  let dir = opts.from ?? dirname(fileURLToPath(import.meta.url));
  for (;;) {
    if (exists(join(dir, 'Cargo.toml'))) {
      for (const profile of ['release', 'debug']) {
        const candidate = join(dir, 'target', profile, 'little-engine');
        if (exists(candidate)) return candidate;
      }
    }
    const parent = resolve(dir, '..');
    if (parent === dir) return 'little-engine';
    dir = parent;
  }
}
