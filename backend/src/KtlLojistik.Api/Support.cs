using System.Security.Claims;
using Microsoft.AspNetCore.OutputCaching;
using Microsoft.IdentityModel.JsonWebTokens;
using KtlLojistik.Application;
using KtlLojistik.Domain;
using KtlLojistik.Infrastructure.Security;

namespace KtlLojistik.Api;

public static class Policies
{
    /// <summary>Kullanıcılar, site ayarları, işlem kayıtları, yönlendirmeler.</summary>
    public const string Admin = "admin";
    /// <summary>Site içeriği ve medya.</summary>
    public const string Content = "content";
    /// <summary>Talepler ve sevkiyatlar.</summary>
    public const string Crm = "crm";
    /// <summary>Oturum açmış her kullanıcı.</summary>
    public const string Any = "any";
}

public class HttpCurrentUser(IHttpContextAccessor http) : ICurrentUser
{
    private ClaimsPrincipal? P => http.HttpContext?.User;
    public Guid? Id => Guid.TryParse(P?.FindFirstValue(JwtRegisteredClaimNames.Sub), out var id) ? id : null;
    public string? UserName => P?.FindFirstValue(Claims.Name);
    public UserRole? Role => Enum.TryParse<UserRole>(P?.FindFirstValue(Claims.Role), out var r) ? r : null;
    public string? Ip => http.HttpContext?.Connection.RemoteIpAddress?.ToString();
    public string? UserAgent => http.HttpContext?.Request.Headers.UserAgent.ToString();
}

/// <summary>İçerik değişince hem API çıktı önbelleği hem SEO sayfa önbelleği boşalır.</summary>
public class ContentCache(IOutputCacheStore store) : IContentCache
{
    private static int _version;
    public static int Version => Volatile.Read(ref _version);

    public void Invalidate()
    {
        Interlocked.Increment(ref _version);
        _ = store.EvictByTagAsync(Tags.Public, CancellationToken.None).AsTask();
    }

    public static class Tags
    {
        public const string Public = "public";
    }
}

public static class SecurityHeaders
{
    /// <summary>
    /// Tarayıcı güvenlik başlıkları. Dış kaynak olarak yalnız Google Analytics/Tag Manager, Meta Pixel (çerez onayından sonra yüklenir)
    /// ve iletişim sayfasındaki Google Haritalar çerçevesine izin verilir.
    /// </summary>
    public static IApplicationBuilder UseSecurityHeaders(this IApplicationBuilder app) => app.Use((ctx, next) =>
    {
        var h = ctx.Response.Headers;
        h.XContentTypeOptions = "nosniff";
        h.XFrameOptions = "DENY";
        h["Referrer-Policy"] = "strict-origin-when-cross-origin";
        h["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()";
        h["Cross-Origin-Opener-Policy"] = "same-origin";
        h.ContentSecurityPolicy = ctx.Request.IsHttps ? Csp + "; upgrade-insecure-requests" : Csp;
        var path = ctx.Request.Path;
        // /api/media ve /api/{sitemap.xml,robots.txt,llms.txt} herkese açık dosyalardır (ön yüz ayrı barındırıldığında buradan sunulur):
        // önbelleğe alınabilir ve taranabilir kalmalı.
        var publicFile = path.StartsWithSegments("/api/media") || path.Value is "/api/sitemap.xml" or "/api/robots.txt" or "/api/llms.txt";
        if (path.StartsWithSegments("/api") && !publicFile) h.CacheControl = "no-store";
        if ((path.StartsWithSegments("/api") && !publicFile) || path.StartsWithSegments("/yonetim")) h["X-Robots-Tag"] = "noindex, nofollow";
        return next(ctx);
    });

    public const string Csp =
        "default-src 'self'; " +
        "script-src 'self' https://www.googletagmanager.com https://connect.facebook.net; " +
        "style-src 'self' 'unsafe-inline'; " +
        "font-src 'self' data:; " +
        "img-src 'self' data: blob: https://*.google-analytics.com https://*.googletagmanager.com https://www.facebook.com; " +
        "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://www.facebook.com; " +
        "frame-src https://www.google.com https://maps.google.com https://www.googletagmanager.com; " +
        "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
}

public static class RefreshCookie
{
    public const string Name = "ktl_rt";
    public const string Path = "/api/auth";

    public static void Set(HttpContext http, string token, DateTime expires) =>
        http.Response.Cookies.Append(Name, token, new CookieOptions
        {
            HttpOnly = true,
            Secure = http.Request.IsHttps || !IsLocal(http),
            SameSite = SameSiteMode.Strict,
            Path = Path,
            Expires = expires,
            IsEssential = true,
        });

    public static void Clear(HttpContext http) =>
        http.Response.Cookies.Delete(Name, new CookieOptions { Path = Path, HttpOnly = true, Secure = http.Request.IsHttps, SameSite = SameSiteMode.Strict });

    private static bool IsLocal(HttpContext http) => http.Request.Host.Host is "localhost" or "127.0.0.1";

    /// <summary>Çerezle gelen isteklerde CSRF koruması: tarayıcı başka siteden bu başlığı CORS ön kontrolü olmadan gönderemez.</summary>
    public static void RequireCsrfHeader(HttpContext http)
    {
        if (http.Request.Headers["X-Requested-With"] != "ktl") throw new ForbiddenException("Geçersiz istek kaynağı.");
    }
}
