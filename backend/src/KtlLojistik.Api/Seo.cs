using System.Globalization;
using System.Net;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Unicode;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Xml;
using Microsoft.Extensions.Caching.Memory;
using KtlLojistik.Application;
using KtlLojistik.Domain;

namespace KtlLojistik.Api;

/// <summary>
/// SEO + GEO (üretken yapay zekâ motorları) için sunucu tarafı sayfa üretimi.
/// Her herkese açık adreste index.html'e o sayfaya özel başlık, açıklama, canonical, Open Graph, coğrafi etiketler ve
/// schema.org JSON-LD eklenir; #root içine de sayfanın anlamlı HTML özeti yazılır. Böylece JavaScript çalıştırmayan
/// arama ve yapay zekâ tarayıcıları (GPTBot, ClaudeBot, PerplexityBot...) içeriğin tamamını görür. React açılınca bu özetin yerini alır.
/// </summary>
public class SeoRenderer(IWebHostEnvironment env, IMemoryCache cache)
{
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() },
        // < > & ' kaçışlanır: </script> ile JSON-LD'den çıkılamaz.
        Encoder = JavaScriptEncoder.Create(UnicodeRanges.All),
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    private string? _template;
    private DateTime _templateTime;

    public record Rendered(int Status, string Html, string? RedirectTo = null);

    /// <summary>index.html bellekte tutulur; yeni sürüm yüklenince (dosya tarihi değişince) yeniden okunur.</summary>
    private string? Template()
    {
        var path = Path.Combine(env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot"), "index.html");
        if (!File.Exists(path)) return null;
        var t = File.GetLastWriteTimeUtc(path);
        if (_template is null || t != _templateTime)
        {
            _template = File.ReadAllText(path);
            _templateTime = t;
        }
        return _template;
    }

    public async Task<Rendered?> RenderAsync(HttpContext http, PublicService pub, CancellationToken ct)
    {
        var template = Template();
        if (template is null) return null;
        var path = http.Request.Path.Value ?? "/";
        if (path.Length > 1) path = path.TrimEnd('/');
        var page = int.TryParse(http.Request.Query["sayfa"], out var p) && p > 1 ? p : 1;
        var key = $"seo:{ContentCache.Version}:{_templateTime.Ticks}:{path.ToLowerInvariant()}:{page}:{BaseUrl(http, null)}";
        if (cache.TryGetValue(key, out Rendered? hit)) return hit;

        var site = await pub.SiteAsync(ct);
        var ctx = new Ctx(site, BaseUrl(http, site), path);
        var result = await BuildAsync(ctx, pub, page, ct);
        var html = template
            .Replace("<!--ssr-head-->", result.Head)
            .Replace("<!--ssr-body-->", result.Body)
            .Replace("<!--ssr-data-->", $"<script id=\"__ktl\" type=\"application/json\">{JsonSerializer.Serialize(new { site, path, data = result.Data }, Json)}</script>");
        var rendered = new Rendered(result.Status, html);
        cache.Set(key, rendered, new MemoryCacheEntryOptions { AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(30), Size = html.Length });
        return rendered;
    }

    public static string BaseUrl(HttpContext http, SiteDto? site)
    {
        var configured = site?.Settings.GetValueOrDefault("seo.siteUrl");
        if (!string.IsNullOrWhiteSpace(configured)) return configured.TrimEnd('/');
        return $"{http.Request.Scheme}://{http.Request.Host}";
    }

    private record Ctx(SiteDto Site, string BaseUrl, string Path)
    {
        public string S(string key, string fallback = "") => Site.Settings.GetValueOrDefault(key) is { Length: > 0 } v ? v : fallback;
        public string Name => S("company.name", "KTL Lojistik");
        public string Abs(string p) => BaseUrl + (p == "/" ? "" : p);
        public string Media(Guid? id) => id is { } g ? $"{BaseUrl}/api/media/{g}" : "";
    }

    private record Result(int Status, string Head, string Body, object? Data);

    private async Task<Result> BuildAsync(Ctx c, PublicService pub, int page, CancellationToken ct)
    {
        var parts = c.Path.Trim('/').Split('/', StringSplitOptions.RemoveEmptyEntries);
        try
        {
            switch (parts)
            {
                case []:
                {
                    var home = await pub.HomeAsync(ct);
                    var body = new StringBuilder();
                    var slide = home.Slides.FirstOrDefault();
                    body.Append($"<section><h1>{E(slide?.Title ?? c.S("company.slogan", c.Name))}</h1><p>{E(slide?.Subtitle ?? c.S("company.description"))}</p>")
                        .Append("<p><a href=\"/teklif-al\">Ücretsiz teklif alın</a></p></section>");
                    body.Append($"<section><h2>{E(c.S("home.servicesTitle", "Hizmetlerimiz"))}</h2><p>{E(c.S("home.servicesText"))}</p><ul>");
                    foreach (var s in home.Services) body.Append($"<li><a href=\"/hizmetler/{E(s.Slug)}\"><h3>{E(s.Title)}</h3></a><p>{E(s.Summary)}</p></li>");
                    body.Append("</ul></section>");
                    if (home.Features.Count > 0)
                    {
                        body.Append($"<section><h2>{E(c.S("home.featuresTitle", "Neden biz?"))}</h2><ul>");
                        foreach (var f in home.Features) body.Append($"<li><strong>{E(f.Title)}</strong>: {E(f.Description)}</li>");
                        body.Append("</ul></section>");
                    }
                    if (home.Steps.Count > 0)
                    {
                        body.Append($"<section><h2>{E(c.S("home.processTitle", "Nasıl çalışıyoruz?"))}</h2><ol>");
                        foreach (var s in home.Steps) body.Append($"<li><strong>{E(s.Title)}</strong>: {E(s.Description)}</li>");
                        body.Append("</ol></section>");
                    }
                    body.Append($"<section><h2>{E(c.S("home.aboutTitle", "Hakkımızda"))}</h2><p>{E(c.S("home.aboutText"))}</p></section>");
                    AppendFaqs(body, home.Faqs);
                    if (home.Posts.Count > 0)
                    {
                        body.Append("<section><h2>Blog</h2><ul>");
                        foreach (var post in home.Posts) body.Append($"<li><a href=\"/blog/{E(post.Slug)}\">{E(post.Title)}</a></li>");
                        body.Append("</ul></section>");
                    }
                    var ld = new List<object> { WebSiteLd(c), OrgLd(c) };
                    if (home.Faqs.Count > 0) ld.Add(FaqLd(home.Faqs));
                    var title = c.S("seo.defaultTitle", c.Name);
                    return Ok(c, title, c.S("seo.defaultDescription", c.S("company.description")), null, body.ToString(), home, ld, absoluteTitle: true);
                }
                case ["hizmetler"]:
                {
                    var services = await pub.ServicesAsync(ct);
                    var body = new StringBuilder("<h1>Hizmetlerimiz</h1><ul>");
                    foreach (var s in services) body.Append($"<li><a href=\"/hizmetler/{E(s.Slug)}\"><h2>{E(s.Title)}</h2></a><p>{E(s.Summary)}</p></li>");
                    body.Append("</ul>");
                    var ld = new List<object>
                    {
                        OrgLd(c), Breadcrumb(c, ("Hizmetler", "/hizmetler")),
                        new Dictionary<string, object?>
                        {
                            ["@context"] = "https://schema.org", ["@type"] = "ItemList",
                            ["itemListElement"] = services.Select((s, i) => new Dictionary<string, object?> { ["@type"] = "ListItem", ["position"] = i + 1, ["url"] = c.Abs("/hizmetler/" + s.Slug), ["name"] = s.Title }).ToList(),
                        },
                    };
                    return Ok(c, "Hizmetlerimiz", $"{c.Name} hizmetleri: " + string.Join(", ", services.Select(s => s.Title)) + ".", null, body.ToString(), services, ld);
                }
                case ["hizmetler", var slug]:
                {
                    var d = await pub.ServiceAsync(slug, ct);
                    var s = d.Service;
                    var body = new StringBuilder($"<article><h1>{E(s.Title)}</h1><p>{E(s.Summary)}</p>");
                    if (!string.IsNullOrWhiteSpace(s.Highlights))
                    {
                        body.Append("<ul>");
                        foreach (var h in s.Highlights.Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)) body.Append($"<li>{E(h)}</li>");
                        body.Append("</ul>");
                    }
                    body.Append(Markdown.ToHtml(s.Body)).Append("</article>");
                    AppendFaqs(body, d.Faqs);
                    var ld = new List<object>
                    {
                        OrgLd(c), Breadcrumb(c, ("Hizmetler", "/hizmetler"), (s.Title, "/hizmetler/" + s.Slug)),
                        new Dictionary<string, object?>
                        {
                            ["@context"] = "https://schema.org", ["@type"] = "Service", ["name"] = s.Title, ["serviceType"] = s.Title,
                            ["description"] = s.Summary, ["url"] = c.Abs("/hizmetler/" + s.Slug), ["image"] = s.ImageId is null ? null : c.Media(s.ImageId),
                            ["provider"] = new Dictionary<string, object?> { ["@id"] = c.BaseUrl + "/#organization" },
                            ["areaServed"] = c.S("geo.areaServed", "Türkiye"),
                        },
                    };
                    if (d.Faqs.Count > 0) ld.Add(FaqLd(d.Faqs));
                    return Ok(c, s.SeoTitle ?? s.Title, s.SeoDescription ?? s.Summary, s.ImageId, body.ToString(), d, ld);
                }
                case ["blog"]:
                {
                    var posts = await pub.PostsAsync(page, 9, ct);
                    var body = new StringBuilder("<h1>Blog</h1><ul>");
                    foreach (var post in posts.Items) body.Append($"<li><a href=\"/blog/{E(post.Slug)}\"><h2>{E(post.Title)}</h2></a><p>{E(post.Excerpt)}</p></li>");
                    body.Append("</ul>");
                    if (posts.Page * posts.PageSize < posts.Total) body.Append($"<a href=\"/blog?sayfa={posts.Page + 1}\">Daha eski yazılar</a>");
                    return Ok(c, page > 1 ? $"Blog – Sayfa {page}" : "Blog: Lojistik Rehberi ve İpuçları",
                        "Taşımacılık, depolama ve dış ticaret lojistiği üzerine rehberler, ipuçları ve güncel bilgiler.", null, body.ToString(), posts,
                        [OrgLd(c), Breadcrumb(c, ("Blog", "/blog"))], canonical: page > 1 ? $"/blog?sayfa={page}" : null);
                }
                case ["blog", var slug]:
                {
                    var d = await pub.PostAsync(slug, ct);
                    var post = d.Post;
                    var body = $"<article><h1>{E(post.Title)}</h1><p><time datetime=\"{post.PublishedAt:yyyy-MM-dd}\">{post.PublishedAt.ToString("d MMMM yyyy", Tr)}</time></p>{Markdown.ToHtml(post.Body)}</article>";
                    var ld = new List<object>
                    {
                        OrgLd(c), Breadcrumb(c, ("Blog", "/blog"), (post.Title, "/blog/" + post.Slug)),
                        new Dictionary<string, object?>
                        {
                            ["@context"] = "https://schema.org", ["@type"] = "BlogPosting", ["headline"] = post.Title, ["description"] = post.SeoDescription ?? post.Excerpt,
                            ["datePublished"] = post.PublishedAt.ToString("o"), ["dateModified"] = (post.UpdatedAt ?? post.PublishedAt).ToString("o"),
                            ["image"] = post.CoverId is null ? null : c.Media(post.CoverId), ["mainEntityOfPage"] = c.Abs("/blog/" + post.Slug),
                            ["author"] = new Dictionary<string, object?> { ["@type"] = "Organization", ["name"] = post.Author ?? c.Name },
                            ["publisher"] = new Dictionary<string, object?> { ["@id"] = c.BaseUrl + "/#organization" },
                            ["keywords"] = post.Tags, ["inLanguage"] = "tr-TR",
                        },
                    };
                    return Ok(c, post.SeoTitle ?? post.Title, post.SeoDescription ?? post.Excerpt, post.CoverId, body, d, ld, ogType: "article");
                }
                case ["sss"]:
                {
                    var faqs = await pub.FaqsAsync(ct);
                    var body = new StringBuilder("<h1>Sıkça Sorulan Sorular</h1>");
                    AppendFaqs(body, faqs, heading: false);
                    return Ok(c, "Sıkça Sorulan Sorular", $"{c.Name} hakkında merak edilenler: fiyatlandırma, sigorta, araç seçenekleri, soğuk zincir ve daha fazlası.",
                        null, body.ToString(), faqs, [OrgLd(c), Breadcrumb(c, ("SSS", "/sss")), FaqLd(faqs)]);
                }
                case ["teklif-al"]:
                    return Ok(c, c.S("quote.title", "Ücretsiz Teklif Alın"), c.S("quote.text"), null,
                        $"<h1>{E(c.S("quote.title", "Ücretsiz Teklif Alın"))}</h1><p>{E(c.S("quote.text"))}</p><p>{E(c.S("quote.responseTime"))}</p>", null,
                        [OrgLd(c), Breadcrumb(c, ("Teklif Al", "/teklif-al"))]);
                case ["iletisim"]:
                {
                    var body = new StringBuilder("<h1>İletişim</h1>").Append(Nap(c));
                    foreach (var b in c.Site.Branches)
                        body.Append($"<section><h2>{E(b.Name)}</h2><p>{E(b.Address)}</p><p>{E(b.Phone)}</p><p>{E(b.WorkingHours)}</p></section>");
                    return Ok(c, "İletişim", $"{c.Name} iletişim bilgileri, adres ve çalışma saatleri. Teklif ve sorularınız için bize ulaşın.", null, body.ToString(), null,
                        [OrgLd(c), Breadcrumb(c, ("İletişim", "/iletisim"))]);
                }
                case ["yonetim", ..]:
                    return new Result(200, "<title>Yönetim Paneli</title><meta name=\"robots\" content=\"noindex, nofollow\">", "", null);
                case [var slug]:
                {
                    var pg = await pub.PageAsync(slug, ct);
                    var body = $"<article><h1>{E(pg.Title)}</h1><p>{E(pg.Subtitle)}</p>{Markdown.ToHtml(pg.Body)}</article>";
                    return Ok(c, pg.SeoTitle ?? pg.Title, pg.SeoDescription ?? pg.Subtitle, pg.ImageId, body, pg,
                        [OrgLd(c), Breadcrumb(c, (pg.Title, "/" + pg.Slug))]);
                }
                default:
                    throw new NotFoundException();
            }
        }
        catch (NotFoundException)
        {
            var head = $"<title>Sayfa bulunamadı{E(c.S("seo.titleSuffix", " | " + c.Name))}</title><meta name=\"robots\" content=\"noindex, follow\">";
            return new Result(404, head, "<h1>Sayfa bulunamadı</h1><p><a href=\"/\">Ana sayfaya dönün</a></p>" + Footer(c), null);
        }
    }

    private Result Ok(Ctx c, string title, string? description, Guid? image, string body, object? data, List<object> ld,
        bool absoluteTitle = false, string? canonical = null, string ogType = "website")
    {
        var fullTitle = absoluteTitle ? title : title + c.S("seo.titleSuffix", " | " + c.Name);
        var desc = Trim(Markdown.ToPlain(description ?? c.S("seo.defaultDescription")), 165);
        var url = c.Abs(canonical ?? c.Path);
        var img = image is not null ? c.Media(image) : c.S("seo.ogImageId") is { Length: > 0 } og ? c.Media(Guid.Parse(og)) : c.BaseUrl + "/og-image.png";
        var h = new StringBuilder();
        h.Append($"<title>{E(fullTitle)}</title>");
        h.Append($"<meta name=\"description\" content=\"{E(desc)}\">");
        if (c.S("seo.keywords") is { Length: > 0 } kw) h.Append($"<meta name=\"keywords\" content=\"{E(kw)}\">");
        h.Append("<meta name=\"robots\" content=\"index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1\">");
        h.Append($"<link rel=\"canonical\" href=\"{E(url)}\">");
        h.Append($"<link rel=\"alternate\" hreflang=\"tr-TR\" href=\"{E(url)}\"><link rel=\"alternate\" hreflang=\"x-default\" href=\"{E(url)}\">");
        h.Append($"<meta property=\"og:type\" content=\"{ogType}\"><meta property=\"og:locale\" content=\"tr_TR\">");
        h.Append($"<meta property=\"og:site_name\" content=\"{E(c.Name)}\"><meta property=\"og:title\" content=\"{E(fullTitle)}\">");
        h.Append($"<meta property=\"og:description\" content=\"{E(desc)}\"><meta property=\"og:url\" content=\"{E(url)}\">");
        h.Append($"<meta name=\"twitter:card\" content=\"{(img.Length > 0 ? "summary_large_image" : "summary")}\">");
        h.Append($"<meta name=\"twitter:title\" content=\"{E(fullTitle)}\"><meta name=\"twitter:description\" content=\"{E(desc)}\">");
        if (img.Length > 0) h.Append($"<meta property=\"og:image\" content=\"{E(img)}\"><meta name=\"twitter:image\" content=\"{E(img)}\">");
        // Yerel SEO: coğrafi etiketler.
        if (c.S("geo.region") is { Length: > 0 } region) h.Append($"<meta name=\"geo.region\" content=\"{E(region)}\">");
        if (c.S("geo.placename") is { Length: > 0 } place) h.Append($"<meta name=\"geo.placename\" content=\"{E(place)}\">");
        if (c.S("geo.latitude") is { Length: > 0 } lat && c.S("geo.longitude") is { Length: > 0 } lng)
            h.Append($"<meta name=\"geo.position\" content=\"{E(lat)};{E(lng)}\"><meta name=\"ICBM\" content=\"{E(lat)}, {E(lng)}\">");
        if (c.S("seo.googleVerification") is { Length: > 0 } g) h.Append($"<meta name=\"google-site-verification\" content=\"{E(g)}\">");
        if (c.S("seo.bingVerification") is { Length: > 0 } bv) h.Append($"<meta name=\"msvalidate.01\" content=\"{E(bv)}\">");
        if (c.S("seo.yandexVerification") is { Length: > 0 } yv) h.Append($"<meta name=\"yandex-verification\" content=\"{E(yv)}\">");
        h.Append($"<link rel=\"alternate\" type=\"text/plain\" title=\"LLM özeti\" href=\"{E(c.BaseUrl)}/llms.txt\">");
        foreach (var o in ld) h.Append($"<script type=\"application/ld+json\">{JsonSerializer.Serialize(Prune(o), Json)}</script>");

        var bodyHtml = Header(c) + $"<main>{body}</main>" + Footer(c);
        return new Result(200, h.ToString(), bodyHtml, data);
    }

    // ---------- HTML parçaları ----------

    private static string Header(Ctx c)
    {
        var sb = new StringBuilder($"<header><a href=\"/\">{E(c.Name)}</a><nav><a href=\"/\">Ana Sayfa</a> <a href=\"/hizmetler\">Hizmetler</a> ");
        foreach (var p in c.Site.Pages.Where(p => p.Slug == "hakkimizda")) sb.Append($"<a href=\"/{E(p.Slug)}\">{E(p.Title)}</a> ");
        sb.Append("<a href=\"/blog\">Blog</a> <a href=\"/sss\">SSS</a> <a href=\"/iletisim\">İletişim</a> <a href=\"/teklif-al\">Teklif Al</a></nav></header>");
        return sb.ToString();
    }

    private static string Footer(Ctx c)
    {
        var sb = new StringBuilder("<footer>");
        sb.Append($"<p>{E(c.S("company.description"))}</p><h2>Hizmetler</h2><ul>");
        foreach (var s in c.Site.Services) sb.Append($"<li><a href=\"/hizmetler/{E(s.Slug)}\">{E(s.Title)}</a></li>");
        sb.Append("</ul><ul>");
        foreach (var p in c.Site.Pages.Where(p => p.ShowInFooter)) sb.Append($"<li><a href=\"/{E(p.Slug)}\">{E(p.Title)}</a></li>");
        sb.Append("</ul>").Append(Nap(c)).Append($"<p>© {DateTime.UtcNow.Year} {E(c.S("company.legalName", c.Name))}</p></footer>");
        return sb.ToString();
    }

    /// <summary>Ad-adres-telefon (NAP): yerel SEO için tüm sayfalarda aynı biçimde.</summary>
    private static string Nap(Ctx c)
    {
        var sb = new StringBuilder("<address>");
        sb.Append($"<strong>{E(c.S("company.legalName", c.Name))}</strong><br>");
        if (c.S("contact.address") is { Length: > 0 } a) sb.Append($"{E(a)}<br>");
        if (c.S("contact.phone") is { Length: > 0 } p) sb.Append($"Telefon: <a href=\"tel:{E(p)}\">{E(PrettyPhone(p))}</a><br>");
        if (c.S("contact.email") is { Length: > 0 } m) sb.Append($"E-posta: <a href=\"mailto:{E(m)}\">{E(m)}</a><br>");
        if (c.S("contact.hours") is { Length: > 0 } h) sb.Append($"Çalışma saatleri: {E(h)}");
        return sb.Append("</address>").ToString();
    }

    private static void AppendFaqs(StringBuilder sb, IReadOnlyList<Faq> faqs, bool heading = true)
    {
        if (faqs.Count == 0) return;
        sb.Append("<section>");
        if (heading) sb.Append("<h2>Sıkça Sorulan Sorular</h2>");
        foreach (var f in faqs) sb.Append($"<h3>{E(f.Question)}</h3><p>{E(f.Answer)}</p>");
        sb.Append("</section>");
    }

    // ---------- schema.org ----------

    private static object WebSiteLd(Ctx c) => new Dictionary<string, object?>
    {
        ["@context"] = "https://schema.org", ["@type"] = "WebSite", ["@id"] = c.BaseUrl + "/#website", ["url"] = c.BaseUrl, ["name"] = c.Name,
        ["inLanguage"] = "tr-TR", ["publisher"] = new Dictionary<string, object?> { ["@id"] = c.BaseUrl + "/#organization" },
    };

    private static object OrgLd(Ctx c)
    {
        var hasLocal = c.S("contact.address").Length > 0 || c.S("contact.phone").Length > 0;
        var sameAs = new[] { "social.instagram", "social.linkedin", "social.facebook", "social.x", "social.youtube" }.Select(k => c.S(k)).Where(v => v.Length > 0).ToList();
        var logo = c.S("brand.logoId") is { Length: > 0 } l ? c.Media(Guid.Parse(l)) : c.BaseUrl + "/logo.png";
        var d = new Dictionary<string, object?>
        {
            ["@context"] = "https://schema.org",
            ["@type"] = hasLocal ? new[] { "Organization", "LocalBusiness" } : "Organization",
            ["@id"] = c.BaseUrl + "/#organization",
            ["name"] = c.Name,
            ["legalName"] = c.S("company.legalName") is { Length: > 0 } ln ? ln : null,
            ["url"] = c.BaseUrl,
            ["logo"] = logo,
            ["image"] = logo,
            ["description"] = c.S("company.description"),
            ["slogan"] = c.S("company.slogan") is { Length: > 0 } sl ? sl : null,
            ["foundingDate"] = c.S("company.foundedYear") is { Length: > 0 } fy ? fy : null,
            ["telephone"] = c.S("contact.phone") is { Length: > 0 } ph ? ph : null,
            ["email"] = c.S("contact.email") is { Length: > 0 } em ? em : null,
            ["areaServed"] = c.S("geo.areaServed") is { Length: > 0 } ar ? ar : null,
            ["sameAs"] = sameAs.Count > 0 ? sameAs : null,
            ["knowsAbout"] = c.Site.Services.Select(s => s.Title).ToList(),
        };
        if (c.S("contact.address") is { Length: > 0 } addr)
            d["address"] = new Dictionary<string, object?>
            {
                ["@type"] = "PostalAddress", ["streetAddress"] = addr, ["addressLocality"] = c.S("contact.district") is { Length: > 0 } dist ? dist : null,
                ["addressRegion"] = c.S("contact.city") is { Length: > 0 } city ? city : null, ["postalCode"] = c.S("contact.postalCode") is { Length: > 0 } pc ? pc : null,
                ["addressCountry"] = "TR",
            };
        if (double.TryParse(c.S("geo.latitude"), CultureInfo.InvariantCulture, out var lat) && double.TryParse(c.S("geo.longitude"), CultureInfo.InvariantCulture, out var lng))
            d["geo"] = new Dictionary<string, object?> { ["@type"] = "GeoCoordinates", ["latitude"] = lat, ["longitude"] = lng };
        if (hasLocal && c.S("contact.hours") is { Length: > 0 } hours) d["openingHours"] = hours;
        if (c.S("contact.phone") is { Length: > 0 } phone)
            d["contactPoint"] = new Dictionary<string, object?> { ["@type"] = "ContactPoint", ["telephone"] = phone, ["contactType"] = "customer service", ["areaServed"] = "TR", ["availableLanguage"] = new[] { "Turkish", "English" } };
        if (c.Site.Branches.Count > 0)
            d["department"] = c.Site.Branches.Select(b => new Dictionary<string, object?>
            {
                ["@type"] = "LocalBusiness", ["name"] = $"{c.Name} – {b.Name}", ["telephone"] = b.Phone, ["email"] = b.Email,
                ["address"] = new Dictionary<string, object?> { ["@type"] = "PostalAddress", ["streetAddress"] = b.Address, ["addressRegion"] = b.City, ["addressCountry"] = "TR" },
                ["geo"] = b.Latitude is { } la && b.Longitude is { } lo ? new Dictionary<string, object?> { ["@type"] = "GeoCoordinates", ["latitude"] = la, ["longitude"] = lo } : null,
            }).ToList();
        return d;
    }

    private static object FaqLd(IEnumerable<Faq> faqs) => new Dictionary<string, object?>
    {
        ["@context"] = "https://schema.org", ["@type"] = "FAQPage",
        ["mainEntity"] = faqs.Select(f => new Dictionary<string, object?>
        {
            ["@type"] = "Question", ["name"] = f.Question,
            ["acceptedAnswer"] = new Dictionary<string, object?> { ["@type"] = "Answer", ["text"] = f.Answer },
        }).ToList(),
    };

    private static object Breadcrumb(Ctx c, params (string Name, string Path)[] items) => new Dictionary<string, object?>
    {
        ["@context"] = "https://schema.org", ["@type"] = "BreadcrumbList",
        ["itemListElement"] = new[] { ("Ana Sayfa", "/") }.Concat(items).Select((x, i) => new Dictionary<string, object?>
        {
            ["@type"] = "ListItem", ["position"] = i + 1, ["name"] = x.Item1, ["item"] = c.Abs(x.Item2),
        }).ToList(),
    };

    // ---------- Yardımcılar ----------

    /// <summary>JSON-LD'den boş (null / boş liste) alanları atar.</summary>
    private static object? Prune(object? o) => o switch
    {
        Dictionary<string, object?> d => d.Where(kv => kv.Value is not null && kv.Value is not System.Collections.ICollection { Count: 0 })
            .ToDictionary(kv => kv.Key, kv => Prune(kv.Value)),
        System.Collections.IEnumerable e and not string => e.Cast<object?>().Select(Prune).ToList(),
        _ => o,
    };

    private static readonly CultureInfo Tr = CultureInfo.GetCultureInfo("tr-TR");
    private static readonly HtmlEncoder Html = HtmlEncoder.Create(UnicodeRanges.All);
    private static string E(string? s) => Html.Encode(s ?? "");
    private static string Trim(string s, int max) => s.Length <= max ? s : s[..(s.LastIndexOf(' ', max - 1) is > 60 and var i ? i : max - 1)] + "…";

    public static string PrettyPhone(string p)
    {
        var d = new string(p.Where(char.IsDigit).ToArray());
        return d.Length == 12 && d.StartsWith("90") ? $"0{d[2..5]} {d[5..8]} {d[8..10]} {d[10..]}" : p;
    }
}

/// <summary>sitemap.xml, robots.txt ve llms.txt (yapay zekâ motorları için özet).</summary>
public static class SeoFiles
{
    /// <summary>
    /// Kökte (site tamamen .NET'ten sunulduğunda) ve /api altında (ön yüz ayrı, statik barındırıldığında;
    /// kökteki web.config bu adreslere yönlendirir) aynı dosyalar.
    /// </summary>
    public static void MapSeoFiles(this WebApplication app)
    {
        MapSeoFilesAt(app, "");
        MapSeoFilesAt(app, "/api");
    }

    private static void MapSeoFilesAt(WebApplication app, string prefix)
    {
        app.MapGet(prefix + "/sitemap.xml", async (HttpContext http, PublicService pub, CancellationToken ct) =>
        {
            var site = await pub.SiteAsync(ct);
            var baseUrl = SeoRenderer.BaseUrl(http, site);
            var entries = await pub.SitemapAsync(ct);
            var sb = new StringBuilder();
            using (var w = XmlWriter.Create(sb, new XmlWriterSettings { Indent = true, Encoding = Encoding.UTF8 }))
            {
                w.WriteStartElement("urlset", "http://www.sitemaps.org/schemas/sitemap/0.9");
                foreach (var e in entries)
                {
                    w.WriteStartElement("url");
                    w.WriteElementString("loc", baseUrl + (e.Path == "/" ? "/" : e.Path));
                    if (e.LastModified is { } lm) w.WriteElementString("lastmod", lm.ToString("yyyy-MM-dd"));
                    w.WriteElementString("changefreq", e.ChangeFrequency);
                    w.WriteElementString("priority", e.Priority.ToString("0.0", CultureInfo.InvariantCulture));
                    w.WriteEndElement();
                }
                w.WriteEndElement();
            }
            return Results.Text(sb.ToString().Replace("encoding=\"utf-16\"", "encoding=\"utf-8\""), "application/xml; charset=utf-8");
        }).AllowAnonymous().CacheOutput("public");

        app.MapGet(prefix + "/robots.txt", async (HttpContext http, PublicService pub, CancellationToken ct) =>
        {
            var site = await pub.SiteAsync(ct);
            var baseUrl = SeoRenderer.BaseUrl(http, site);
            var sb = new StringBuilder();
            // /api'nin tamamı değil: görseller (/api/media) ve site haritası (/api/sitemap.xml) taranabilir kalmalı.
            sb.AppendLine("User-agent: *").AppendLine("Allow: /").AppendLine("Disallow: /yonetim")
                .AppendLine("Disallow: /api/admin/").AppendLine("Disallow: /api/auth/").AppendLine("Disallow: /api/public/").AppendLine();
            if (site.Settings.GetValueOrDefault("seo.allowAiCrawlers") == "false")
                foreach (var bot in new[] { "GPTBot", "ChatGPT-User", "OAI-SearchBot", "ClaudeBot", "Claude-Web", "PerplexityBot", "Google-Extended", "CCBot", "Applebot-Extended" })
                    sb.AppendLine($"User-agent: {bot}").AppendLine("Disallow: /").AppendLine();
            sb.AppendLine($"Sitemap: {baseUrl}/sitemap.xml");
            return Results.Text(sb.ToString(), "text/plain; charset=utf-8");
        }).AllowAnonymous().CacheOutput("public");

        // llms.txt (llmstxt.org): yapay zekâ asistanlarının şirketi doğru tanıtması için yapılandırılmış özet.
        app.MapGet(prefix + "/llms.txt", async (HttpContext http, PublicService pub, CancellationToken ct) =>
        {
            var site = await pub.SiteAsync(ct);
            string S(string k) => site.Settings.GetValueOrDefault(k) ?? "";
            var baseUrl = SeoRenderer.BaseUrl(http, site);
            var name = S("company.name") is { Length: > 0 } n ? n : "KTL Lojistik";
            var services = await pub.ServicesAsync(ct);
            var faqs = await pub.FaqsAsync(ct);
            var posts = await pub.PostsAsync(1, 30, ct);
            var sb = new StringBuilder();
            sb.AppendLine($"# {name}").AppendLine();
            sb.AppendLine($"> {S("company.description")}").AppendLine();
            if (S("company.slogan") is { Length: > 0 } slogan) sb.AppendLine($"Slogan: {slogan}");
            if (S("geo.areaServed") is { Length: > 0 } area) sb.AppendLine($"Hizmet bölgesi: {area}");
            if (S("contact.phone") is { Length: > 0 } phone) sb.AppendLine($"Telefon: {SeoRenderer.PrettyPhone(phone)}");
            if (S("contact.email") is { Length: > 0 } email) sb.AppendLine($"E-posta: {email}");
            if (S("contact.address") is { Length: > 0 } addr) sb.AppendLine($"Adres: {addr}");
            if (S("contact.hours") is { Length: > 0 } hours) sb.AppendLine($"Çalışma saatleri: {hours}");
            sb.AppendLine($"Teklif formu: {baseUrl}/teklif-al").AppendLine();
            sb.AppendLine("## Hizmetler").AppendLine();
            foreach (var s in services) sb.AppendLine($"- [{s.Title}]({baseUrl}/hizmetler/{s.Slug}): {s.Summary}");
            sb.AppendLine().AppendLine("## Sıkça sorulan sorular").AppendLine();
            foreach (var f in faqs) sb.AppendLine($"### {f.Question}").AppendLine(f.Answer).AppendLine();
            if (posts.Items.Count > 0)
            {
                sb.AppendLine("## Rehberler").AppendLine();
                foreach (var p in posts.Items) sb.AppendLine($"- [{p.Title}]({baseUrl}/blog/{p.Slug}): {p.Excerpt}");
                sb.AppendLine();
            }
            sb.AppendLine("## Kurumsal").AppendLine();
            foreach (var p in site.Pages) sb.AppendLine($"- [{p.Title}]({baseUrl}/{p.Slug})");
            return Results.Text(sb.ToString(), "text/plain; charset=utf-8");
        }).AllowAnonymous().CacheOutput("public");
    }
}
