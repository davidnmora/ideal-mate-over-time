import { basename } from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, type Plugin } from 'vite';
import { parseScript, ScriptError } from './src/lib/script.ts';

/** Turns script/*.md into steps, and stops the build on a mistake in one. */
function scriptFiles(): Plugin {
  return {
    name: 'script-files',
    enforce: 'pre',
    transform(code, id) {
      if (!/\/script\/[^/]+\.md$/.test(id)) return;
      try {
        return { code: `export default ${JSON.stringify(parseScript(code, `script/${basename(id)}`))}`, map: null };
      } catch (e) {
        if (e instanceof ScriptError) this.error({ message: e.message, loc: { file: id, line: e.line, column: 0 } });
        throw e;
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [scriptFiles(), svelte()],
  build: { assetsInlineLimit: 0 },
});
