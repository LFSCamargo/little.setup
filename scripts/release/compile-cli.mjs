import { fileURLToPath } from 'node:url';

const [outfile] = process.argv.slice(2);
if (!outfile) throw new Error('Expected an output path for the compiled CLI');

const result = await Bun.build({
  entrypoints: [fileURLToPath(new URL('../../apps/cli/src/main.tsx', import.meta.url))],
  compile: { outfile, autoloadDotenv: false, autoloadBunfig: false },
  define: { 'process.env.DEV': '"false"' },
  plugins: [
    {
      name: 'disable-ink-devtools',
      setup(build) {
        // Ink loads this optional debugger only in development. Keep it out of the executable.
        build.onResolve({ filter: /^\.\/devtools\.js$/ }, ({ importer }) => {
          if (importer.endsWith('/ink/build/reconciler.js')) {
            return { path: 'ink-devtools', namespace: 'release' };
          }
        });
        build.onLoad({ filter: /^ink-devtools$/, namespace: 'release' }, () => ({
          contents: 'export {};',
          loader: 'js',
        }));
      },
    },
  ],
});

if (!result.success) throw new Error('Compiling the CLI failed');
