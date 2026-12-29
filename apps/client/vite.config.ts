import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const FORMAT_GUARD = '/* clang-format off */\n';

function formatterGuard(): Plugin {
  let outDir = 'dist';
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return walk(full);
      return /\.m?js$/.test(entry.name) ? [full] : [];
    });
  return {
    name: 'xp-formatter-guard',
    apply: 'build',
    enforce: 'post',
    configResolved(cfg) {
      outDir = path.resolve(cfg.root, cfg.build.outDir);
    },
    closeBundle() {
      for (const file of walk(outDir)) {
        const src = readFileSync(file, 'utf8');
        if (!src.startsWith(FORMAT_GUARD)) {
          writeFileSync(file, FORMAT_GUARD + src);
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), formatterGuard()],
  base: './',
  esbuild: { legalComments: 'none' },
  build: {
    outDir: 'dist',
    sourcemap: false,
    target: 'es2022',
    assetsDir: 'assets',
    chunkSizeWarningLimit: 900,
  },
  server: {
    host: '127.0.0.1',
    port: 5174,
  },
  preview: { host: '127.0.0.1', port: 4173 },
});
