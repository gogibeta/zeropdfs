import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import tailwind from '@astrojs/tailwind';

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'https://zeropdf.cv',
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    preact({ compat: true }),
    tailwind({ applyBaseStyles: false }),
  ],
  vite: {
    worker: {
      format: 'es',
    },
    resolve: {
      alias: {
        react: 'preact/compat',
        'react-dom': 'preact/compat',
        'react-dom/test-utils': 'preact/test-utils',
        'react/jsx-runtime': 'preact/jsx-runtime',
      },
    },
    build: {
      chunkSizeWarningLimit: 1800,
      sourcemap: false,
      minify: 'terser',
      terserOptions: {
        module: true,
        compress: {
          drop_debugger: true,
          passes: 2,
        },
        format: {
          comments: false,
        },
      },
    },
  },
});
