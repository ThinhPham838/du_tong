import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

const build = String(Date.now());
// version.txt sits next to the page so an open app can tell it is out of date
const version = { name: 'version', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.txt', source: build }); } };

// one self-contained HTML: opens from a phone's storage or from any web host
export default defineConfig({ define: { __BUILD__: JSON.stringify(build) }, plugins: [react(), viteSingleFile(), version], build: { chunkSizeWarningLimit: 2000 } });
