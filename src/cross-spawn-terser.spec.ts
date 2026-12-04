import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * Minimum patched versions for the advisories tracked in
 * GHSA-ghv9-86vm-4v8m (cross-spawn) and GHSA-6jpm-p5cq-9q44 (terser).
 */
const MINIMUM_VERSIONS: Record<string, string> = {
  'cross-spawn': '7.1.0',
  terser: '5.51.3',
};

function compareVersions(left: string, right: string): number {
  const parse = (version: string): number[] =>
    version
      .split('-')[0]
      .split('.')
      .map((part) => Number.parseInt(part, 10) || 0);
  const a = parse(left);
  const b = parse(right);
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) {
      return diff;
    }
  }
  return 0;
}

describe('cross-spawn and terser security updates', () => {
  const lockfilePath = join(__dirname, '..', 'package-lock.json');
  const lockfile = JSON.parse(readFileSync(lockfilePath, 'utf8')) as {
    packages: Record<string, { version?: string }>;
  };

  it.each(Object.entries(MINIMUM_VERSIONS))(
    'resolves %s at or above the patched version %s',
    (name, minimum) => {
      const entries = Object.entries(lockfile.packages)
        .filter(
          ([key]) =>
            key === `node_modules/${name}` ||
            key.endsWith(`/node_modules/${name}`),
        )
        .map(([key, value]) => ({ key, version: value.version }));

      expect(entries.length).toBeGreaterThan(0);
      const outdated = entries.filter(
        ({ version }) =>
          version !== undefined && compareVersions(version, minimum) < 0,
      );

      expect(outdated).toEqual([]);
    },
  );
});