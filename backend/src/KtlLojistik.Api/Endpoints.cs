using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using KtlLojistik.Application;
using KtlLojistik.Domain;
using KtlLojistik.Infrastructure.Persistence;

namespace KtlLojistik.Api;

public static class Endpoints
{
    public static void MapApi(this WebApplication app)
    {
        var api = app.MapGroup("/api");
        api.MapGet("/health", () => Results.Ok(new { status = "ok" })).AllowAnonymous();
        api.MapFallback(() => Results.Problem(title: "Uç nokta bulunamadı.", statusCode: 404)).AllowAnonymous();

        MapAuth(api);
        MapPublic(api);
        MapAdmin(api.MapGroup("/admin"));

        // Görseller: kimliği değişmeyen dosyalar → 1 yıl tarayıcı önbelleği.
        // Asıl adres /api/media (ön yüz ayrı barındırıldığında da backend'e düşer); /media eski bağlantılar için.
        app.MapGet("/api/media/{id:guid}", Media).AllowAnonymous().CacheOutput("media");
        app.MapGet("/media/{id:guid}", Media).AllowAnonymous().CacheOutput("media");

        static async Task<IResult> Media(Guid id, AppDbContext db, HttpContext http, CancellationToken ct)
        {
            var m = await db.Media.AsNoTracking().Where(x => x.Id == id).Select(x => new { x.ContentType, x.Data, x.Sha256 }).FirstOrDefaultAsync(ct);
            if (m is null) return Results.NotFound();
            var etag = $"\"{m.Sha256[..16]}\"";
            http.Response.Headers.ETag = etag;
            http.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
            if (http.Request.Headers.IfNoneMatch == etag) return Results.StatusCode(304);
            return Results.Bytes(m.Data, m.ContentType);
        }
    }

    private static void MapAuth(RouteGroupBuilder api)
    {
        var auth = api.MapGroup("/auth");
        auth.MapPost("/login", async (LoginRequest req, AuthService s, HttpContext http, CancellationToken ct) =>
        {
            var r = await s.LoginAsync(req, ct);
            if (r.TwoFactorChallenge is { } challenge) return Results.Ok(new { twoFactorRequired = true, challenge });
            RefreshCookie.Set(http, r.Auth!.RefreshToken, r.Auth.RefreshExpiresAt);
            return Results.Ok(new { r.Auth.AccessToken, r.Auth.ExpiresAt, r.Auth.User });
        }).AllowAnonymous().RequireRateLimiting("auth");

        auth.MapPost("/login/2fa", async (TwoFactorLoginRequest req, AuthService s, HttpContext http, CancellationToken ct) =>
        {
            var r = await s.LoginTwoFactorAsync(req, ct);
            RefreshCookie.Set(http, r.RefreshToken, r.RefreshExpiresAt);
            return Results.Ok(new { r.AccessToken, r.ExpiresAt, r.User });
        }).AllowAnonymous().RequireRateLimiting("auth");

        auth.MapPost("/refresh", async (AuthService s, HttpContext http, CancellationToken ct) =>
        {
            RefreshCookie.RequireCsrfHeader(http);
            try
            {
                var r = await s.RefreshAsync(http.Request.Cookies[RefreshCookie.Name], ct);
                RefreshCookie.Set(http, r.RefreshToken, r.RefreshExpiresAt);
                return Results.Ok(new { r.AccessToken, r.ExpiresAt, r.User });
            }
            catch (UnauthorizedException)
            {
                RefreshCookie.Clear(http);
                throw;
            }
        }).AllowAnonymous().RequireRateLimiting("refresh");

        auth.MapPost("/logout", async (AuthService s, HttpContext http, CancellationToken ct) =>
        {
            RefreshCookie.RequireCsrfHeader(http);
            await s.LogoutAsync(http.Request.Cookies[RefreshCookie.Name], ct);
            RefreshCookie.Clear(http);
            return Results.NoContent();
        }).AllowAnonymous();

        auth.MapGet("/me", (AuthService s, CancellationToken ct) => s.MeAsync(ct)).RequireAuthorization(Policies.Any);
        auth.MapPost("/change-password", async (ChangePasswordRequest req, AuthService s, HttpContext http, CancellationToken ct) =>
        {
            await s.ChangePasswordAsync(req, ct);
            RefreshCookie.Clear(http);
            return Results.NoContent();
        }).RequireAuthorization(Policies.Any).RequireRateLimiting("auth");

        auth.MapPost("/2fa/setup", (AuthService s, CancellationToken ct) => s.BeginTwoFactorSetupAsync(ct)).RequireAuthorization(Policies.Any);
        auth.MapPost("/2fa/enable", async (TwoFactorCodeRequest req, AuthService s, HttpContext http, CancellationToken ct) =>
        {
            await s.EnableTwoFactorAsync(req, ct);
            RefreshCookie.Clear(http);
            return Results.NoContent();
        }).RequireAuthorization(Policies.Any).RequireRateLimiting("auth");
        auth.MapPost("/2fa/disable", async (TwoFactorCodeRequest req, AuthService s, HttpContext http, CancellationToken ct) =>
        {
            await s.DisableTwoFactorAsync(req, ct);
            RefreshCookie.Clear(http);
            return Results.NoContent();
        }).RequireAuthorization(Policies.Any).RequireRateLimiting("auth");
    }

    private static void MapPublic(RouteGroupBuilder api)
    {
        var pub = api.MapGroup("/public").AllowAnonymous();
        pub.MapGet("/site", (PublicService s, CancellationToken ct) => s.SiteAsync(ct)).CacheOutput("public");
        pub.MapGet("/home", (PublicService s, CancellationToken ct) => s.HomeAsync(ct)).CacheOutput("public");
        pub.MapGet("/services", (PublicService s, CancellationToken ct) => s.ServicesAsync(ct)).CacheOutput("public");
        pub.MapGet("/services/{slug}", (string slug, PublicService s, CancellationToken ct) => s.ServiceAsync(slug, ct)).CacheOutput("public");
        pub.MapGet("/posts", (int? page, PublicService s, CancellationToken ct) => s.PostsAsync(page, 9, ct)).CacheOutput("public");
        pub.MapGet("/posts/{slug}", (string slug, PublicService s, CancellationToken ct) => s.PostAsync(slug, ct)).CacheOutput("public");
        pub.MapGet("/pages/{slug}", (string slug, PublicService s, CancellationToken ct) => s.PageAsync(slug, ct)).CacheOutput("public");
        pub.MapGet("/faqs", (PublicService s, CancellationToken ct) => s.FaqsAsync(ct)).CacheOutput("public");
        pub.MapPost("/leads", async (CreateLeadRequest req, LeadService s, CancellationToken ct) =>
        {
            await s.CreatePublicAsync(req, ct);
            // Bot tuzağına düşen istek de aynı yanıtı alır (bot olduğunu anlamasın).
            return Results.Ok(new { ok = true });
        }).RequireRateLimiting("lead");
    }

    private static void MapAdmin(RouteGroupBuilder admin)
    {
        admin.MapGet("/dashboard", (DashboardService s, CancellationToken ct) => s.GetAsync(ct)).RequireAuthorization(Policies.Any);

        // ---------- Kullanıcılar ----------
        var users = admin.MapGroup("/users").RequireAuthorization(Policies.Admin);
        users.MapGet("/", (UserService s, CancellationToken ct) => s.ListAsync(ct));
        users.MapPost("/", (CreateUserRequest req, UserService s, CancellationToken ct) => s.CreateAsync(req, ct));
        users.MapPut("/{id:guid}", (Guid id, UpdateUserRequest req, UserService s, CancellationToken ct) => s.UpdateAsync(id, req, ct));
        users.MapDelete("/{id:guid}", async (Guid id, UserService s, CancellationToken ct) => { await s.DeleteAsync(id, ct); return Results.NoContent(); });
        users.MapPost("/{id:guid}/reset-password", async (Guid id, ResetPasswordRequest req, UserService s, CancellationToken ct) => { await s.ResetPasswordAsync(id, req, ct); return Results.NoContent(); });
        users.MapPost("/{id:guid}/reset-2fa", async (Guid id, UserService s, CancellationToken ct) => { await s.ResetTwoFactorAsync(id, ct); return Results.NoContent(); });
        users.MapPost("/{id:guid}/unlock", async (Guid id, UserService s, CancellationToken ct) => { await s.UnlockAsync(id, ct); return Results.NoContent(); });
        // Talep atama listesi için (Satış rolü de görebilir): yalnız ad ve kimlik.
        admin.MapGet("/team", async (AppDbContext db, CancellationToken ct) =>
            await db.Users.AsNoTracking().Where(u => u.IsActive).OrderBy(u => u.FullName).Select(u => new { u.Id, u.FullName }).ToListAsync(ct))
            .RequireAuthorization(Policies.Crm);

        // ---------- Ayarlar ----------
        admin.MapGet("/settings", (SettingsService s, CancellationToken ct) => s.GetAllAsync(ct)).RequireAuthorization(Policies.Content);
        admin.MapPut("/settings", (SaveSettingsRequest req, SettingsService s, CancellationToken ct) => s.SaveAsync(req, ct)).RequireAuthorization(Policies.Admin);

        // ---------- Medya ----------
        var media = admin.MapGroup("/media").RequireAuthorization(Policies.Content);
        media.MapGet("/", (string? q, int? page, int? pageSize, MediaService s, CancellationToken ct) => s.ListAsync(q, page, pageSize, ct));
        media.MapPost("/", async (IFormFile file, [FromForm] int? width, [FromForm] int? height, [FromForm] string? alt, MediaService s, CancellationToken ct) =>
        {
            await using var stream = file.OpenReadStream();
            return await s.UploadAsync(new MediaUpload(stream, file.FileName, file.Length, width ?? 0, height ?? 0, alt), ct);
        }).DisableAntiforgery();
        media.MapPut("/{id:guid}", (Guid id, UpdateMediaRequest req, MediaService s, CancellationToken ct) => s.UpdateAsync(id, req, ct));
        media.MapGet("/{id:guid}/usage", (Guid id, MediaService s, CancellationToken ct) => s.UsageAsync(id, ct));
        media.MapDelete("/{id:guid}", async (Guid id, MediaService s, CancellationToken ct) => { await s.DeleteAsync(id, ct); return Results.NoContent(); });

        // ---------- İçerik ----------
        admin.MapContent<HeroSlide>("/slides", Policies.Content);
        admin.MapContent<Service>("/services", Policies.Content);
        admin.MapContent<Stat>("/stats", Policies.Content);
        admin.MapContent<Feature>("/features", Policies.Content);
        admin.MapContent<ProcessStep>("/steps", Policies.Content);
        admin.MapContent<Testimonial>("/testimonials", Policies.Content);
        admin.MapContent<ClientLogo>("/clients", Policies.Content);
        admin.MapContent<Faq>("/faqs", Policies.Content);
        admin.MapContent<BlogPost>("/posts", Policies.Content);
        admin.MapContent<Page>("/pages", Policies.Content);
        admin.MapContent<Branch>("/branches", Policies.Content);
        admin.MapContent<Redirect>("/redirects", Policies.Admin);

        // ---------- Talepler ----------
        var leads = admin.MapGroup("/leads").RequireAuthorization(Policies.Crm);
        leads.MapGet("/", ([AsParameters] LeadQuery q, LeadService s, CancellationToken ct) => s.ListAsync(q, ct));
        leads.MapPut("/{id:guid}", (Guid id, UpdateLeadRequest req, LeadService s, CancellationToken ct) => s.UpdateAsync(id, req, ct));
        leads.MapDelete("/{id:guid}", async (Guid id, LeadService s, CancellationToken ct) => { await s.DeleteAsync(id, ct); return Results.NoContent(); })
            .RequireAuthorization(Policies.Content);
        leads.MapGet("/export", async ([AsParameters] LeadQuery q, LeadService s, CancellationToken ct) =>
            Results.File(await s.ExportCsvAsync(q, ct), "text/csv; charset=utf-8", $"ktl-talepler-{DateTime.UtcNow:yyyyMMdd}.csv"));

        // ---------- Sevkiyatlar ----------
        var ships = admin.MapGroup("/shipments").RequireAuthorization(Policies.Crm);
        ships.MapGet("/", (string? q, int? page, int? pageSize, ShipmentService s, CancellationToken ct) => s.ListAsync(q, page, pageSize, ct));
        ships.MapGet("/{id:guid}", (Guid id, ShipmentService s, CancellationToken ct) => s.GetAsync(id, ct));
        ships.MapPost("/", (SaveShipmentRequest req, ShipmentService s, CancellationToken ct) => s.SaveAsync(null, req, ct));
        ships.MapPut("/{id:guid}", (Guid id, SaveShipmentRequest req, ShipmentService s, CancellationToken ct) => s.SaveAsync(id, req, ct));
        ships.MapDelete("/{id:guid}", async (Guid id, ShipmentService s, CancellationToken ct) => { await s.DeleteAsync(id, ct); return Results.NoContent(); });
        ships.MapPost("/{id:guid}/events", (Guid id, AddShipmentEventRequest req, ShipmentService s, CancellationToken ct) => s.AddEventAsync(id, req, ct));
        ships.MapDelete("/{id:guid}/events/{eventId:guid}", (Guid id, Guid eventId, ShipmentService s, CancellationToken ct) => s.DeleteEventAsync(id, eventId, ct));

        // ---------- İşlem kayıtları ----------
        admin.MapGet("/audit", (string? q, int? page, int? pageSize, AuditService s, CancellationToken ct) => s.ListAsync(q, page, pageSize, ct))
            .RequireAuthorization(Policies.Admin);
    }

    /// <summary>Her içerik türü için aynı uç noktalar: listele, getir, ekle, güncelle, sil, sırala.</summary>
    private static void MapContent<T>(this RouteGroupBuilder admin, string path, string policy) where T : ContentEntity, new()
    {
        var g = admin.MapGroup(path).RequireAuthorization(policy);
        g.MapGet("/", (ContentService<T> s, CancellationToken ct) => s.ListAsync(ct));
        g.MapGet("/{id:guid}", (Guid id, ContentService<T> s, CancellationToken ct) => s.GetAsync(id, ct));
        g.MapPost("/", (T input, ContentService<T> s, CancellationToken ct) => s.SaveAsync(null, input, ct));
        g.MapPut("/{id:guid}", (Guid id, T input, ContentService<T> s, CancellationToken ct) => s.SaveAsync(id, input, ct));
        g.MapDelete("/{id:guid}", async (Guid id, ContentService<T> s, CancellationToken ct) => { await s.DeleteAsync(id, ct); return Results.NoContent(); });
        g.MapPost("/reorder", async (ReorderRequest req, ContentService<T> s, CancellationToken ct) => { await s.ReorderAsync(req, ct); return Results.NoContent(); });
    }
}
