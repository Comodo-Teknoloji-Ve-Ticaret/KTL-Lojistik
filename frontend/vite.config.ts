import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Sunucu (.NET) her sayfa için index.html'deki <!--ssr-head--> ve <!--ssr-body--> yerlerine SEO içeriği yazar.
 * Geliştirme sunucusu ve GitHub Pages demosunda sunucu olmadığı için varsayılan başlık eklenir.
 */
function defaultHead(enabled: boolean): Plugin {
  return {
    name: 'ktl-default-head',
    transformIndexHtml(html) {
      if (!enabled) return html
      return html.replace(
        '<!--ssr-head-->',
        '<title>KTL Lojistik | Yurt İçi ve Uluslararası Taşımacılık, Depolama</title>' +
          '<meta name="description" content="KTL Lojistik ile komple ve parsiyel yük, uluslararası taşımacılık, depolama ve proje taşımacılığı.">',
      )
    },
  }
}

export default defineConfig(({ mode, command }) => ({
  // GitHub Pages demo: https://comodo-teknoloji-ve-ticaret.github.io/KTL-Lojistik/
  base: mode === 'demo' ? '/KTL-Lojistik/' : '/',
  plugins: [react(), defaultHead(command === 'serve' || mode === 'demo')],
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
