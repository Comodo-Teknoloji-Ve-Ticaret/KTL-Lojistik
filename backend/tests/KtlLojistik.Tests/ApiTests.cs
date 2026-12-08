using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using KtlLojistik.Infrastructure.Security;

namespace KtlLojistik.Tests;

public class Factory : WebApplicationFactory<Program>
{
    private readonly string _db = Path.Combine(Path.GetTempPath(), $"ktl-test-{Guid.NewGuid():N}.db");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.UseSetting("ConnectionStrings:Db", $"Data Source={_db}");
        builder.UseSetting("RateLimit:AuthPerMinute", "1000");
        builder.UseSetting("RateLimit:LeadPerMinute", "1000");
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        try { File.Delete(_db); } catch { /* yoksay */ }
    }
}

public class ApiTests(Factory f) : IClassFixture<Factory>
{
    private const string AdminPw = "KtlAdmin2026!";
    private static readonly JsonSerializerOptions J = new(JsonSerializerDefaults.Web);

    private HttpClient Client()
    {
        var c = f.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true, AllowAutoRedirect = false });
        c.DefaultRequestHeaders.Add("X-Requested-With", "ktl");
        return c;
    }

    private async Task<HttpClient> LoginAsync(string user = "admin", string pw = AdminPw)
    {
        var c = Client();
        var r = await c.PostAsJsonAsync("/api/auth/login", new { userName = user, password = pw });
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        var body = await r.Content.ReadFromJsonAsync<JsonObject>();
        c.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", body!["accessToken"]!.GetValue<string>());
        return c;
    }

    private static object Lead(string name = "Test Kişi", bool consent = true, string? website = null, int elapsed = 5000) => new
    {
        type = "Quote", fullName = name, phone = "0532 111 22 33", consent, website, elapsedMs = elapsed, serviceName = "Parsiyel Taşımacılık", origin = "İstanbul",
    };

    [Fact]
    public async Task Public_site_and_home_return_seeded_content()
    {
        var c = Client();
        var site = await c.GetFromJsonAsync<JsonObject>("/api/public/site");
        Assert.Equal("KTL Lojistik", site!["settings"]!["company.name"]!.GetValue<string>());
        Assert.False(site["settings"]!.AsObject().ContainsKey("notify.leadEmails")); // gizli ayar herkese açık değil
        var home = await c.GetFromJsonAsync<JsonObject>("/api/public/home");
        Assert.Equal(9, home!["services"]!.AsArray().Count);
        Assert.True(home["faqs"]!.AsArray().Count > 0);
    }

    [Fact]
    public async Task Blog_post_detail_returns_post_and_related_posts()
    {
        var c = Client();
        var posts = await c.GetFromJsonAsync<JsonObject>("/api/public/posts");
        var slug = posts!["items"]!.AsArray()[0]!["slug"]!.GetValue<string>();
        var r = await c.GetAsync($"/api/public/posts/{slug}");
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        var page = await r.Content.ReadFromJsonAsync<JsonObject>();
        Assert.DoesNotContain(page!["related"]!.AsArray(), p => p!["slug"]!.GetValue<string>() == slug);
    }

    [Fact]
    public async Task Lead_requires_consent_and_contact()
    {
        var c = Client();
        var r = await c.PostAsJsonAsync("/api/public/leads", Lead(consent: false));
        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        r = await c.PostAsJsonAsync("/api/public/leads", new { type = "Quote", fullName = "Ad Soyad", consent = true, elapsedMs = 5000 });
        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
    }

    [Fact]
    public async Task Bot_submissions_are_silently_dropped()
    {
        var c = Client();
        var name = "Bot " + Guid.NewGuid().ToString("N")[..6];
        Assert.Equal(HttpStatusCode.OK, (await c.PostAsJsonAsync("/api/public/leads", Lead(name, website: "http://spam"))).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await c.PostAsJsonAsync("/api/public/leads", Lead(name, elapsed: 300))).StatusCode);
        var admin = await LoginAsync();
        var list = await admin.GetFromJsonAsync<JsonObject>($"/api/admin/leads?q={Uri.EscapeDataString(name)}");
        Assert.Equal(0, list!["total"]!.GetValue<int>());
    }

    [Fact]
    public async Task Real_lead_is_stored_with_normalized_phone()
    {
        var c = Client();
        var name = "Gerçek " + Guid.NewGuid().ToString("N")[..6];
        Assert.Equal(HttpStatusCode.OK, (await c.PostAsJsonAsync("/api/public/leads", Lead(name))).StatusCode);
        var admin = await LoginAsync();
        var list = await admin.GetFromJsonAsync<JsonObject>($"/api/admin/leads?q={Uri.EscapeDataString(name)}");
        var lead = list!["items"]!.AsArray().Single()!;
        Assert.Equal("+905321112233", lead["phone"]!.GetValue<string>());
        Assert.Equal("New", lead["status"]!.GetValue<string>());
    }

    [Fact]
    public async Task Admin_endpoints_require_authentication()
    {
        var c = Client();
        Assert.Equal(HttpStatusCode.Unauthorized, (await c.GetAsync("/api/admin/leads")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await c.GetAsync("/api/admin/settings")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await c.PostAsJsonAsync("/api/admin/services", new { title = "x" })).StatusCode);
    }

    [Fact]
    public async Task Wrong_password_locks_account_after_five_attempts()
    {
        var admin = await LoginAsync();
        var r = await admin.PostAsJsonAsync("/api/admin/users", new { userName = "kilit.test", fullName = "Kilit Test", role = "Sales", password = "Baslangic2026x" });
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        var c = Client();
        for (var i = 0; i < 5; i++)
            Assert.Equal(HttpStatusCode.Unauthorized, (await c.PostAsJsonAsync("/api/auth/login", new { userName = "kilit.test", password = "yanlis-sifre-1" })).StatusCode);
        var locked = await c.PostAsJsonAsync("/api/auth/login", new { userName = "kilit.test", password = "Baslangic2026x" });
        Assert.Equal(HttpStatusCode.Unauthorized, locked.StatusCode);
        Assert.Contains("kilitli", await locked.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Sales_role_cannot_edit_content_and_must_change_password_first()
    {
        var admin = await LoginAsync();
        await admin.PostAsJsonAsync("/api/admin/users", new { userName = "satis.test", fullName = "Satış Test", role = "Sales", password = "Baslangic2026x" });
        var sales = await LoginAsync("satis.test", "Baslangic2026x");
        // Geçici şifreyle yalnız kimlik uç noktaları açık.
        Assert.Equal(HttpStatusCode.Forbidden, (await sales.GetAsync("/api/admin/leads")).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await sales.PostAsJsonAsync("/api/auth/change-password", new { currentPassword = "Baslangic2026x", newPassword = "YeniSifre2026x" })).StatusCode);
        // Şifre değişince eski erişim anahtarı geçersiz.
        Assert.Equal(HttpStatusCode.Unauthorized, (await sales.GetAsync("/api/admin/leads")).StatusCode);
        sales = await LoginAsync("satis.test", "YeniSifre2026x");
        Assert.Equal(HttpStatusCode.OK, (await sales.GetAsync("/api/admin/leads")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await sales.PostAsJsonAsync("/api/admin/services", new { title = "Yetkisiz" })).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await sales.GetAsync("/api/admin/users")).StatusCode);
    }

    [Fact]
    public async Task Content_crud_generates_slug_and_rejects_duplicates_and_bad_links()
    {
        var admin = await LoginAsync();
        var r = await admin.PostAsJsonAsync("/api/admin/services", new { title = "Soğuk Zincir Taşımacılığı", slug = "", isActive = true, isFeatured = true });
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        var created = await r.Content.ReadFromJsonAsync<JsonObject>();
        Assert.Equal("soguk-zincir-tasimaciligi", created!["slug"]!.GetValue<string>());
        Assert.Equal(HttpStatusCode.OK, (await Client().GetAsync("/api/public/services/soguk-zincir-tasimaciligi")).StatusCode);

        var dup = await admin.PostAsJsonAsync("/api/admin/services", new { title = "Soğuk zincir taşımacılığı", isActive = true });
        Assert.Equal(HttpStatusCode.Conflict, dup.StatusCode);

        var xss = await admin.PostAsJsonAsync("/api/admin/slides", new { title = "x", ctaText = "Tıkla", ctaUrl = "javascript:alert(1)", isActive = true });
        Assert.Equal(HttpStatusCode.BadRequest, xss.StatusCode);

        var id = created["id"]!.GetValue<string>();
        Assert.Equal(HttpStatusCode.NoContent, (await admin.DeleteAsync($"/api/admin/services/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Client().GetAsync("/api/public/services/soguk-zincir-tasimaciligi")).StatusCode);
    }

    [Fact]
    public async Task Media_upload_accepts_real_images_and_rejects_svg()
    {
        var admin = await LoginAsync();
        // 1x1 PNG
        var png = Convert.FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==");
        var ok = await admin.PostAsync("/api/admin/media", Form(png, "nokta.png", "image/png"));
        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
        var m = await ok.Content.ReadFromJsonAsync<JsonObject>();
        var get = await Client().GetAsync(m!["url"]!.GetValue<string>());
        Assert.Equal("image/png", get.Content.Headers.ContentType!.MediaType);

        var svg = "<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>"u8.ToArray();
        var bad = await admin.PostAsync("/api/admin/media", Form(svg, "kotu.png", "image/png"));
        Assert.Equal(HttpStatusCode.BadRequest, bad.StatusCode);
    }

    private static MultipartFormDataContent Form(byte[] bytes, string name, string type)
    {
        var content = new ByteArrayContent(bytes);
        content.Headers.ContentType = new MediaTypeHeaderValue(type);
        return new MultipartFormDataContent { { content, "file", name }, { new StringContent("1"), "width" }, { new StringContent("1"), "height" } };
    }

    [Fact]
    public async Task Refresh_token_rotation_detects_reuse()
    {
        var c = Client();
        var login = await c.PostAsJsonAsync("/api/auth/login", new { userName = "admin", password = AdminPw });
        var cookie = login.Headers.GetValues("Set-Cookie").First(h => h.StartsWith("ktl_rt=")).Split(';')[0];
        Assert.Contains("httponly", login.Headers.GetValues("Set-Cookie").First(h => h.StartsWith("ktl_rt=")).ToLowerInvariant());

        var raw = f.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false });
        HttpRequestMessage Refresh() => new(HttpMethod.Post, "/api/auth/refresh") { Headers = { { "Cookie", cookie }, { "X-Requested-With", "ktl" } } };
        Assert.Equal(HttpStatusCode.OK, (await raw.SendAsync(Refresh())).StatusCode);
        // Aynı (artık kullanılmış) anahtar tekrar gelirse reddedilir.
        Assert.Equal(HttpStatusCode.Unauthorized, (await raw.SendAsync(Refresh())).StatusCode);
        // CSRF başlığı olmadan yenileme yapılamaz.
        var noCsrf = new HttpRequestMessage(HttpMethod.Post, "/api/auth/refresh") { Headers = { { "Cookie", cookie } } };
        Assert.Equal(HttpStatusCode.Forbidden, (await raw.SendAsync(noCsrf)).StatusCode);
    }

    [Fact]
    public async Task Two_factor_login_flow()
    {
        var admin = await LoginAsync();
        await admin.PostAsJsonAsync("/api/admin/users", new { userName = "iki.adim", fullName = "İki Adım", role = "Editor", password = "Baslangic2026x" });
        var u = await LoginAsync("iki.adim", "Baslangic2026x");
        await u.PostAsJsonAsync("/api/auth/change-password", new { currentPassword = "Baslangic2026x", newPassword = "YeniSifre2026x" });
        u = await LoginAsync("iki.adim", "YeniSifre2026x");

        var setup = await (await u.PostAsync("/api/auth/2fa/setup", null)).Content.ReadFromJsonAsync<JsonObject>();
        var secret = TotpService.Decode(setup!["secret"]!.GetValue<string>());
        var step = DateTimeOffset.UtcNow.ToUnixTimeSeconds() / 30;
        Assert.Equal(HttpStatusCode.NoContent, (await u.PostAsJsonAsync("/api/auth/2fa/enable", new { code = TotpService.Compute(secret, step) })).StatusCode);

        var c = Client();
        var first = await (await c.PostAsJsonAsync("/api/auth/login", new { userName = "iki.adim", password = "YeniSifre2026x" })).Content.ReadFromJsonAsync<JsonObject>();
        Assert.True(first!["twoFactorRequired"]!.GetValue<bool>());
        Assert.False(first.ContainsKey("accessToken"));
        var challenge = first["challenge"]!.GetValue<string>();
        // Etkinleştirmede kullanılan kod tekrar kullanılamaz; bir sonraki adımın kodu kabul edilir.
        Assert.Equal(HttpStatusCode.Unauthorized, (await c.PostAsJsonAsync("/api/auth/login/2fa", new { challenge, code = TotpService.Compute(secret, step) })).StatusCode);
        var ok = await c.PostAsJsonAsync("/api/auth/login/2fa", new { challenge, code = TotpService.Compute(secret, step + 1) });
        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await c.PostAsJsonAsync("/api/auth/login/2fa", new { challenge = "sahte", code = "123456" })).StatusCode);
    }

    [Fact]
    public async Task Split_hosting_serves_seo_files_and_media_under_api()
    {
        var c = Client();
        var robots = await c.GetStringAsync("/api/robots.txt");
        Assert.Contains("Disallow: /api/admin/", robots);
        Assert.DoesNotContain("Disallow: /api/\n", robots.Replace("\r", ""));
        Assert.Contains("/hizmetler/parsiyel-tasimacilik", await c.GetStringAsync("/api/sitemap.xml"));
        Assert.Contains("## Hizmetler", await c.GetStringAsync("/api/llms.txt"));
        Assert.Equal(HttpStatusCode.NotFound, (await c.GetAsync($"/api/media/{Guid.NewGuid()}")).StatusCode);
        // Herkese açık dosyalar arama motorlarından gizlenmez; panel/veri uç noktaları gizlenir.
        Assert.False((await c.GetAsync("/api/sitemap.xml")).Headers.Contains("X-Robots-Tag"));
        Assert.True((await c.GetAsync("/api/public/site")).Headers.Contains("X-Robots-Tag"));
    }

    [Fact]
    public async Task Api_mounted_as_iis_sub_application_keeps_routes()
    {
        // IIS /api uygulamasında istek PathBase="/api", Path="/public/site" olarak gelir.
        var ctx = await f.Server.SendAsync(h =>
        {
            h.Request.Method = "GET";
            h.Request.PathBase = "/api";
            h.Request.Path = "/public/site";
        });
        Assert.Equal(200, ctx.Response.StatusCode);
    }

    [Fact]
    public async Task Seo_files_and_security_headers()
    {
        var c = Client();
        var robots = await c.GetStringAsync("/robots.txt");
        Assert.Contains("Disallow: /yonetim", robots);
        Assert.Contains("Sitemap:", robots);
        var sitemap = await c.GetStringAsync("/sitemap.xml");
        Assert.Contains("/hizmetler/parsiyel-tasimacilik", sitemap);
        Assert.Contains("/blog/parsiyel-mi-komple-yuk-mu", sitemap);
        var llms = await c.GetStringAsync("/llms.txt");
        Assert.Contains("## Hizmetler", llms);

        var r = await c.GetAsync("/api/public/site");
        Assert.Equal("nosniff", r.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("DENY", r.Headers.GetValues("X-Frame-Options").Single());
        Assert.Contains("frame-ancestors 'none'", r.Headers.GetValues("Content-Security-Policy").Single());
    }

    [Fact]
    public async Task Admin_settings_whitelist_and_validation()
    {
        var admin = await LoginAsync();
        var bad = await admin.PutAsJsonAsync("/api/admin/settings", new { values = new Dictionary<string, string?> { ["analytics.gaId"] = "G-1\"><script>" } });
        Assert.Equal(HttpStatusCode.BadRequest, bad.StatusCode);
        var ok = await admin.PutAsJsonAsync("/api/admin/settings", new { values = new Dictionary<string, string?> { ["contact.phone"] = "0212 555 44 33", ["bilinmeyen.anahtar"] = "x" } });
        var s = await ok.Content.ReadFromJsonAsync<JsonObject>();
        Assert.Equal("+902125554433", s!["contact.phone"]!.GetValue<string>());
        Assert.False(s.ContainsKey("bilinmeyen.anahtar"));
    }
}
