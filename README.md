# KTL Lojistik — Kurumsal Web Sitesi ve Yönetim Paneli

Kurumsal lojistik sitesi + içerik/satış yönetim paneli. Tüm metinler, görseller, hizmetler, SSS, blog, şubeler, SEO ayarları panelden yönetilir; kod değişikliği gerekmez.

**Demo (GitHub Pages, sunucusuz):** https://comodo-teknoloji-ve-ticaret.github.io/KTL-Lojistik/ — panel: `/yonetim`, `admin` / `KtlAdmin2026!` (demo verisi yalnız tarayıcıda tutulur).

| Katman | Teknoloji |
| --- | --- |
| Ön yüz | React 19 · TypeScript · Vite · MUI 7 (`frontend/`) |
| Arka uç | .NET 10 · Clean Architecture: `Domain` · `Application` · `Infrastructure` · `Api` (`backend/`) |
| Veritabanı | SQL Server (üretim, tablolar `ktl_` önekli) · SQLite (yerel geliştirme) |

## Özellikler

**Ziyaretçi sitesi** — ana sayfa (slayt, hızlı teklif şeridi, araç filosu, rakamlar, hizmetler, neden biz, süreç, yorumlar, referanslar, SSS, blog), hizmet detay sayfaları (yapışkan teklif formu), 3 adımlı teklif sihirbazı (e-posta veya WhatsApp ile gönderim), iletişim (harita), blog, SSS, sabit sayfalar (Hakkımızda, KVKK, Çerez), 404. Mobilde alt sabit Ara / WhatsApp / Teklif çubuğu, masaüstünde WhatsApp düğmesi.

**Satış ve pazarlama** — her formda KVKK onayı + ayrı pazarlama izni; talebin kaynağı (UTM, yönlendiren site, açılış sayfası) kaydedilir; GA4 / GTM / Meta Pixel çerez onayından sonra yüklenir ve form gönderimi `generate_lead` dönüşümü olarak raporlanır; yeni talepte e-posta bildirimi; panelde talep durumu (Yeni → Arandı → Teklif → Kazanıldı/Kaybedildi), sorumlu atama, iç notlar, CSV dışa aktarım, kaynak/hizmet grafikleri.

**SEO + GEO** — her sayfa sunucuda üretilir: sayfaya özel başlık, açıklama, canonical, Open Graph/Twitter, coğrafi etiketler, schema.org JSON-LD (Organization/LocalBusiness, WebSite, Service, FAQPage, BlogPosting, BreadcrumbList, ItemList) ve sayfanın tam HTML içeriği — JavaScript çalıştırmayan arama ve yapay zekâ tarayıcıları (GPTBot, ClaudeBot, PerplexityBot…) içeriği eksiksiz görür. Dinamik `sitemap.xml`, `robots.txt`, `llms.txt`; 301 yönlendirme yöneticisi; gerçek 404 durum kodu; panelde Google önizlemeli SEO alanları; görseller yüklenirken WebP'ye çevrilip küçültülür.

**Güvenlik** — JWT (15 dk) + httpOnly/SameSite=Strict yenileme çerezi, anahtar döndürme ve çalıntı anahtar tespiti; her istekte hesap/yetki damgası kontrolü (şifre/rol değişince oturumlar anında düşer); PBKDF2 şifre özeti; 5 hatada 15 dk kilit; TOTP iki adımlı doğrulama (anahtar şifreli saklanır, kod tekrar kullanılamaz); rol tabanlı yetki (Yönetici / Editör / Satış); geçici şifrede zorunlu değişim; hız sınırları (giriş, form); bot tuzağı + süre kontrolü; CSP, HSTS, X-Frame-Options, nosniff; yükleme dosyası türü içerikten tespit (SVG/HTML reddedilir); CSV formül enjeksiyonu koruması; tüm işlemler işlem kaydında.

## Yerel çalıştırma

```bash
# API (SQLite, demo verisi, admin / KtlAdmin2026!) → http://localhost:5070
cd backend && dotnet run --project src/KtlLojistik.Api
# Ön yüz (geliştirme) → http://localhost:5190   (API'ye vekil)
cd frontend && npm install && npm run dev
# Sunucu tarafı SEO ile tam site: ön yüzü API'ye göm → http://localhost:5070
cd frontend && npm run build:server
# Testler
cd backend && dotnet test
```

## Sunucuya kurulum (Plesk / IIS)

1. Veritabanı: uygulama ilk açılışta migration'ı kendisi uygular (`Database:Migrate=true`). Elle kurmak isterseniz `docs/sql/01-initial.sql`.
2. `./deploy/yayinla.sh` → `deploy/publish/` klasörünü site köküne yükleyin.
3. `deploy/web.config.ornek`'i sunucuda `web.config` olarak düzenleyin: bağlantı dizesi, en az 48 karakterlik `Jwt__Key`, ilk yönetici şifresi, (isteğe bağlı) SMTP. **Gerçek değerler repoya girmez.**
4. Siteyi HTTPS ile açın, `/yonetim`'e girin, şifrenizi değiştirin, 2FA'yı açın.
5. Panel → Site ayarları: **Site adresi (seo.siteUrl)**, telefon, adres, WhatsApp, Search Console doğrulama kodu. Ardından Google Search Console'a `https://alanadi/sitemap.xml` gönderin.

### Ayrık kurulum (client kökte, backend /api'de)

1. `./deploy/ayrik-yayinla.sh` → `deploy/publish/client/` site köküne, `deploy/publish/api/` `/api` klasörüne yüklenir.
2. Kök `web.config`: `deploy/kok.web.config` (sayfa adresleri `index.html`'e; `robots.txt`, `sitemap.xml`, `llms.txt`, eski `/media/...` → `/api`).
3. `/api/web.config`: `deploy/api.web.config.ornek`'i gerçek değerlerle sunucuda tutun. Plesk'te `/api` klasörünü uygulama olarak işaretlemek önerilir.
4. Bu kurulumda sayfalar sunucuda üretilmez (SEO etiketleri JavaScript ile gelir); site haritası, robots.txt ve görseller çalışmaya devam eder.

## Yayından önce doldurulması gerekenler

- İletişim bilgileri, adres ve koordinat (panel → Site ayarları).
- Hizmet listesi ve metinleri: örnek içeriktir, firmanın gerçek hizmetlerine göre düzenleyin.
- Ana sayfadaki rakamlar (81 il, %99 vb.) örnektir; gerçek verilerle değiştirin ya da kapatın.
- KVKK ve çerez metinleri taslaktır; hukukçu kontrolü gerekir.
- Gerçek fotoğraflar (slayt, hizmet, hakkımızda); müşteri yorumları ve referans logoları (yalnız izinli, gerçek olanlar).
