const BROWSER = ['./node_modules/@sparticuz/chromium/bin/**', './node_modules/playwright-core/**'];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Server-only packages that must not be bundled: jsdom pulls in optional
  // native deps it can live without, and @sparticuz/chromium resolves a
  // compressed browser next to its own file — rewriting its paths breaks it.
  serverExternalPackages: ['jsdom', 'playwright-core', 'sharp', 'axe-core', '@sparticuz/chromium'],

  // The browser is 60MB of brotli archives that nothing imports by name, so
  // tracing leaves them out and the function has no Chromium to launch. Only
  // the routes that run an audit need them. playwright-core is the same story on a smaller
  // scale: it reads its own browsers.json at runtime, which tracing misses.
  outputFileTracingIncludes: {
    '/api/audit': BROWSER,
    // The weekly audits: the schedule's own route, and the admin's "Audit now".
    '/api/cron/weekly/site': BROWSER,
    '/admin/weekly/run': BROWSER,
    // The free contrast checker's "check a website".
    '/api/tools/contrast': BROWSER,
    '/api/tools/palette': BROWSER,
  },
};

export default nextConfig;
