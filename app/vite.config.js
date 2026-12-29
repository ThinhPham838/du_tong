import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// one self-contained HTML: opens from a phone's storage or from any web host
export default defineConfig({ plugins: [react(), viteSingleFile()], build: { chunkSizeWarningLimit: 2000 } });
