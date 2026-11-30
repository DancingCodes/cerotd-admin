export default defineNuxtConfig({
  compatibilityDate: '2026-09-23',
  modules: ['@nuxt/ui'],
  ssr: false,
  ui: { colorMode: false },
  fonts: { providers: { google: false, googleicons: false } },
  runtimeConfig: {
    adminApiToken: '',
    mysqlUrl: '',
    cosSecretId: '',
    cosSecretKey: '',
    cosBucketUrl: '',
    cosPublicBaseUrl: '',
    portalOrigin: '',
    public: { portalOrigin: 'https://cerotdweb.cerotd.com' }
  },
  routeRules: { '/admin/**': { ssr: false } },
  css: ['~/assets/css/main.css'],
  typescript: { strict: true }
})
