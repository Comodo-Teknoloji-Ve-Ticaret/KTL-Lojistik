using System.IO.Compression;
using System.Security.Claims;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.ResponseCompression;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using KtlLojistik.Api;
using KtlLojistik.Application;
using KtlLojistik.Infrastructure;
using KtlLojistik.Infrastructure.Persistence;
using KtlLojistik.Infrastructure.Security;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(k => { k.AddServerHeader = false; k.Limits.MaxRequestBodySize = 10 * 1024 * 1024; });
builder.Services.Configure<FormOptions>(o => o.MultipartBodyLengthLimit = 10 * 1024 * 1024);

builder.Services.AddApplication().AddInfrastructure(builder.Configuration);
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUser, HttpCurrentUser>();
builder.Services.AddSingleton<IContentCache, ContentCache>();
builder.Services.AddSingleton<SeoRenderer>();
builder.Services.AddMemoryCache(o => o.SizeLimit = 64 * 1024 * 1024);
builder.Services.AddProblemDetails();
builder.Services.ConfigureHttpJsonOptions(o =>
{
    o.SerializerOptions.Converters.Add(new JsonStringEnumConverter());
    o.SerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.Never;
});
builder.Services.AddResponseCompression(o =>
{
    o.EnableForHttps = true;
    o.Providers.Add<BrotliCompressionProvider>();
    o.Providers.Add<GzipCompressionProvider>();
    o.MimeTypes = ResponseCompressionDefaults.MimeTypes.Concat(["image/svg+xml", "application/xml", "text/plain"]);
});
builder.Services.Configure<BrotliCompressionProviderOptions>(o => o.Level = CompressionLevel.Fastest);
builder.Services.AddOutputCache(o =>
{
    o.AddPolicy("public", p => p.Expire(TimeSpan.FromMinutes(30)).Tag(ContentCache.Tags.Public).SetVaryByQuery("page"));
    o.AddPolicy("media", p => p.Expire(TimeSpan.FromHours(6)));
});

var jwt = builder.Configuration.GetSection("Jwt").Get<JwtOptions>() ?? new JwtOptions();
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o =>
{
    o.MapInboundClaims = false;
    o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidIssuer = JwtOptions.Issuer,
        ValidAudience = JwtOptions.Audience,
        IssuerSigningKey = jwt.SigningKey(),
        ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
        RoleClaimType = Claims.Role,
        NameClaimType = Claims.Name,
        ClockSkew = TimeSpan.FromSeconds(30),
    };
    o.Events = new JwtBearerEvents
    {
        // Her istekte: hesap hâlâ aktif mi, şifre/rol/2FA değişmedi mi? Değiştiyse eski anahtar anında geçersiz.
        OnTokenValidated = async ctx =>
        {
            var sub = ctx.Principal?.FindFirstValue(JwtRegisteredClaimNames.Sub);
            var stamp = ctx.Principal?.FindFirstValue(Claims.Stamp);
            var db = ctx.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
            var state = Guid.TryParse(sub, out var id)
                ? await db.Users.AsNoTracking().Where(u => u.Id == id && u.IsActive && u.SecurityStamp == stamp)
                    .Select(u => new { u.MustChangePassword }).FirstOrDefaultAsync(ctx.HttpContext.RequestAborted)
                : null;
            if (state is null) ctx.Fail("Oturum geçersiz.");
            else if (state.MustChangePassword) ctx.HttpContext.Items["must-change-password"] = true;
        },
    };
});
builder.Services.AddAuthorizationBuilder()
    .AddPolicy(Policies.Admin, p => p.RequireAuthenticatedUser().RequireRole("Admin"))
    .AddPolicy(Policies.Content, p => p.RequireAuthenticatedUser().RequireRole("Admin", "Editor"))
    .AddPolicy(Policies.Crm, p => p.RequireAuthenticatedUser().RequireRole("Admin", "Editor", "Sales"))
    .AddPolicy(Policies.Any, p => p.RequireAuthenticatedUser().RequireRole("Admin", "Editor", "Sales"))
    .SetFallbackPolicy(new Microsoft.AspNetCore.Authorization.AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());

builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    string Ip(HttpContext h) => h.Connection.RemoteIpAddress?.ToString() ?? "?";
    string UserOrIp(HttpContext h) => h.User.FindFirstValue(JwtRegisteredClaimNames.Sub) ?? Ip(h);
    RateLimitPartition<string> Fixed(string key, int permits, TimeSpan window) =>
        RateLimitPartition.GetFixedWindowLimiter(key, _ => new FixedWindowRateLimiterOptions { PermitLimit = permits, Window = window });
    o.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(h => Fixed(UserOrIp(h), 600, TimeSpan.FromMinutes(1)));
    o.AddPolicy("auth", h => Fixed(Ip(h), builder.Configuration.GetValue("RateLimit:AuthPerMinute", 10), TimeSpan.FromMinutes(1)));
    o.AddPolicy("refresh", h => Fixed(Ip(h), 60, TimeSpan.FromMinutes(1)));
    o.AddPolicy("lead", h => Fixed(Ip(h), builder.Configuration.GetValue("RateLimit:LeadPerMinute", 5), TimeSpan.FromMinutes(1)));
    o.OnRejected = async (ctx, ct) =>
    {
        ctx.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
        await Results.Problem(title: "Çok fazla istek. Lütfen biraz bekleyip tekrar deneyin.", statusCode: 429).ExecuteAsync(ctx.HttpContext);
    };
});

var corsOrigins = builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? [];
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.WithOrigins(corsOrigins).AllowAnyHeader().AllowAnyMethod().AllowCredentials()));

var app = builder.Build();

// Ön yüz ayrı barındırılıp backend sitenin /api klasöründe IIS uygulaması olarak çalıştığında IIS "/api"yi PathBase'e ayırır
// (istek yolu "/public/site" gelir). Uç noktalar "/api/..." ile tanımlı olduğundan önek yola geri eklenir; dış adresler değişmez.
app.Use((ctx, next) =>
{
    if (ctx.Request.PathBase.Equals("/api", StringComparison.OrdinalIgnoreCase))
    {
        ctx.Request.Path = "/api" + ctx.Request.Path;
        ctx.Request.PathBase = PathString.Empty;
    }
    return next(ctx);
});

// Veritabanı: SQL Server'da migration, yerel SQLite'ta şema doğrudan oluşturulur. Ardından ilk veriler.
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    if (db.Database.IsSqlite()) await db.Database.EnsureCreatedAsync();
    else if (app.Configuration.GetValue("Database:Migrate", true)) await db.Database.MigrateAsync();
    await scope.ServiceProvider.GetRequiredService<Seeder>().RunAsync(CancellationToken.None);
}

if (app.Configuration.GetValue("Proxy:Trusted", false))
{
    var fwd = new ForwardedHeadersOptions { ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto };
    fwd.KnownIPNetworks.Clear();
    fwd.KnownProxies.Clear();
    app.UseForwardedHeaders(fwd);
}

app.UseExceptionHandler(errorApp => errorApp.Run(async ctx =>
{
    var ex = ctx.Features.Get<IExceptionHandlerFeature>()?.Error;
    var (status, title) = ex switch
    {
        BadRequestException b => (400, b.Message),
        UnauthorizedException u => (401, u.Message),
        ForbiddenException f => (403, f.Message),
        NotFoundException n => (404, n.Message),
        ConflictException c => (409, c.Message),
        BadHttpRequestException b => (b.StatusCode, b.StatusCode == 413 ? "Dosya çok büyük." : "İstek geçersiz."),
        System.Text.Json.JsonException => (400, "İstek gövdesi okunamadı. Zorunlu alanları kontrol edin."),
        _ => (500, "Beklenmeyen bir hata oluştu."),
    };
    if (status == 500) app.Logger.LogError(ex, "İşlenmeyen hata: {Path}", ctx.Request.Path);
    ctx.Response.StatusCode = status;
    var extensions = ex is BadRequestException { Errors: { } errs } ? new Dictionary<string, object?> { ["errors"] = errs } : null;
    await Results.Problem(title: title, statusCode: status, extensions: extensions).ExecuteAsync(ctx);
}));

app.UseSecurityHeaders();
if (!app.Environment.IsDevelopment()) app.UseHsts();
app.UseResponseCompression();
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = c =>
    {
        var h = c.Context.Response.Headers;
        if (c.Context.Request.Path.StartsWithSegments("/assets")) h.CacheControl = "public,max-age=31536000,immutable";
        else if (c.File.Name == "index.html") h.CacheControl = "no-cache";
        else h.CacheControl = "public,max-age=86400";
    },
});
app.UseRouting();
app.UseCors();
app.UseAuthentication();
app.UseRateLimiter();
app.UseAuthorization();
app.UseOutputCache();

// Şifresi sıfırlanan kullanıcı, yeni şifre belirleyene kadar yalnız kimlik uç noktalarını kullanabilir.
app.Use((ctx, next) =>
{
    if (ctx.Items.ContainsKey("must-change-password") && ctx.Request.Path.StartsWithSegments("/api") && !ctx.Request.Path.StartsWithSegments("/api/auth"))
    {
        ctx.Response.StatusCode = 403;
        return Results.Problem(title: "Devam etmeden önce şifrenizi değiştirmelisiniz.", statusCode: 403).ExecuteAsync(ctx);
    }
    return next(ctx);
});

app.MapApi();
app.MapSeoFiles();

// Diğer tüm sayfalar: eski adres yönlendirmesi → sunucu tarafı SEO'lu index.html.
app.MapFallback(async (HttpContext http, SeoRenderer seo, PublicService pub, CancellationToken ct) =>
{
    var path = http.Request.Path.Value ?? "/";
    if (path.StartsWith("/api/") || path.StartsWith("/media/") || path.StartsWith("/assets/")) return Results.NotFound();
    if (path != "/" && !path.StartsWith("/yonetim") && await pub.FindRedirectAsync(path, ct) is { } r)
        return Results.Redirect(r.ToPath, permanent: r.IsPermanent);
    var page = await seo.RenderAsync(http, pub, ct);
    if (page is null) return Results.Text("Ön yüz derlenmemiş: frontend klasöründe 'npm run build' çalıştırıp çıktıyı wwwroot'a kopyalayın.", "text/plain; charset=utf-8", statusCode: 404);
    http.Response.Headers.CacheControl = "no-cache";
    return Results.Content(page.Html, "text/html; charset=utf-8", statusCode: page.Status);
}).AllowAnonymous();

app.Run();

public partial class Program;
