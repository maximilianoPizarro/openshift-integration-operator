import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const nm = path.resolve(root, 'node_modules');

export default defineConfig({
  plugins: [react()],
  base: '/',
  resolve: {
    alias: [
      // @kaoto/kaoto 2.14.0 exports only the public API. Catalog providers live under lib/.
      {
        find: /^@kaoto\/kaoto\/lib\/(.*)$/,
        replacement: path.join(nm, '@kaoto/kaoto/lib') + '/$1',
      },
      { find: /^~(.+)/, replacement: path.join(nm, '$1') },
    ],
  },
  css: {
    preprocessorOptions: {
      scss: {
        loadPaths: [nm, path.join(nm, '@patternfly/patternfly')],
        silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'slash-div'],
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 8000,
  },
  server: { port: 8080, host: true },
});
