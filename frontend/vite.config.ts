import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Sunucu (.NET) her sayfa için index.html'deki <!--ssr-head--> ve <!--ssr-body--> yerlerine SEO içeriği yazar.
 * Sunucunun sayfa üretmediği durumlarda (geliştirme, GitHub Pages demosu, ayrık/statik barındırma: --mode static)
 * varsayılan başlık, açıklama ve paylaşım etiketleri eklenir; sayfa açılınca useSeo sayfaya özel başlığı yazar.
 */
const TITLE = 'KTL Lojistik | Moto Kurye, Sanal Market ve İlaç Lojistiği, Frigorifik Araç'
const DESCRIPTION =
  'KTL Lojistik ile moto kurye, sanal market lojistiği, şehir içi ilaç taşımacılığı ve 5 m³–17 m³ frigorifik/standart araç hizmetleri. 7/24 hizmet, sigortalı ve zamanında teslimat için hemen ücretsiz teklif alın.'

function defaultHead(enabled: boolean): Plugin {
  return {
    name: 'ktl-default-head',
    transformIndexHtml(html) {
      if (!enabled) return html
      return html.replace(
        '<!--ssr-head-->',
        `<title>${TITLE}</title>` +
          `<meta name="description" content="${DESCRIPTION}">` +
          '<meta property="og:type" content="website"><meta property="og:locale" content="tr_TR"><meta property="og:site_name" content="KTL Lojistik">' +
          `<meta property="og:title" content="${TITLE}"><meta property="og:description" content="${DESCRIPTION}">` +
          '<meta property="og:image" content="/og-image.png"><meta name="twitter:card" content="summary_large_image">',
      )
    },
  }
}

export default defineConfig(({ mode, command }) => ({
  // GitHub Pages demo: https://comodo-teknoloji-ve-ticaret.github.io/KTL-Lojistik/
  base: mode === 'demo' ? '/KTL-Lojistik/' : '/',
  plugins: [react(), defaultHead(command === 'serve' || mode === 'demo' || mode === 'static')],
  server: {
    port: 5190,
    fs: { allow: ['..'] },
    proxy: {
      '/api': { target: 'http://localhost:5070', changeOrigin: false },
      '/media': { target: 'http://localhost:5070', changeOrigin: false },
    },
  },
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        // Ziyaretçi sitesi yalnız react + mui parçalarını indirir; grafik/tablo kütüphaneleri panel açılınca yüklenir.
        manualChunks(id: string) {
          if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id)) return 'react'
        },
      },
    },
  },
}))
