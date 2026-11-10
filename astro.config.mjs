import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Static output only: `npm run build` writes plain files to dist/, which AWS Amplify Hosting serves.
export default defineConfig({
  site: 'https://ifthikarali.dev',
  integrations: [sitemap()],
  devToolbar: { enabled: false },
  server: { port: 4321, host: true },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
});
