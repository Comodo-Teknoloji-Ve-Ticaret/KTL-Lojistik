using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using KtlLojistik.Application;
using KtlLojistik.Domain;

namespace KtlLojistik.Infrastructure.Persistence;

/// <summary>
/// İlk kurulum: yönetici hesabı (yapılandırmadan) ve başlangıç içeriği (content/seed.json — ön yüz demosu da aynı dosyayı kullanır).
/// İçerik yalnız veritabanı boşken eklenir; panelde yapılan değişikliklerin üzerine asla yazılmaz.
/// </summary>
public class Seeder(AppDbContext db, IPasswordHasher hasher, IConfiguration config, TimeProvider time, ILogger<Seeder> log)
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { NumberHandling = JsonNumberHandling.AllowReadingFromString };

    public async Task RunAsync(CancellationToken ct)
    {
        var now = time.GetUtcNow().UtcDateTime;
        await SeedAdminAsync(now, ct);
        if (!await db.SiteSettings.AnyAsync(ct) && !await db.Services.AnyAsync(ct)) await SeedContentAsync(now, ct);
        if (config.GetValue("Seed:Demo", false)) await SeedDemoAsync(now, ct);
    }

    private async Task SeedAdminAsync(DateTime now, CancellationToken ct)
    {
        if (await db.Users.AnyAsync(ct)) return;
        var user = config["Seed:AdminUser"] ?? "admin";
        var password = config["Seed:AdminPassword"];
        if (string.IsNullOrWhiteSpace(password))
        {
            log.LogWarning("Hiç kullanıcı yok ve Seed:AdminPassword tanımlı değil: yönetici oluşturulmadı.");
            return;
        }
        PasswordPolicy.Validate(password);
        db.Users.Add(new User
        {
            UserName = UserService.NormalizeUserName(user),
            FullName = config["Seed:AdminName"] ?? "Site Yöneticisi",
            PasswordHash = hasher.Hash(password),
            Role = UserRole.Admin,
            MustChangePassword = !config.GetValue("Seed:Demo", false),
            CreatedAt = now,
        });
        await db.SaveChangesAsync(ct);
        log.LogInformation("İlk yönetici oluşturuldu: {User}", user);
    }

    private async Task SeedContentAsync(DateTime now, CancellationToken ct)
    {
        await using var stream = typeof(Seeder).Assembly.GetManifestResourceStream("KtlLojistik.seed.json")
                                 ?? throw new InvalidOperationException("seed.json gömülü kaynak bulunamadı.");
        var seed = await JsonSerializer.DeserializeAsync<SeedFile>(stream, Json, ct) ?? throw new InvalidOperationException("seed.json okunamadı.");

        foreach (var (k, v) in seed.Settings)
            if (SettingKeys.All.ContainsKey(k)) db.SiteSettings.Add(new SiteSetting { Key = k, Value = string.IsNullOrEmpty(v) ? null : v, UpdatedAt = now });

        var order = 0;
        foreach (var s in seed.Slides) { s.CreatedAt = now; s.SortOrder = ++order; db.HeroSlides.Add(s); }
        order = 0;
        foreach (var s in seed.Stats) { s.CreatedAt = now; s.SortOrder = ++order; db.Stats.Add(s); }
        order = 0;
        foreach (var s in seed.Features) { s.CreatedAt = now; s.SortOrder = ++order; db.Features.Add(s); }
        order = 0;
        foreach (var s in seed.Steps) { s.CreatedAt = now; s.SortOrder = ++order; db.ProcessSteps.Add(s); }
        order = 0;
        foreach (var s in seed.Services) { s.CreatedAt = now; s.SortOrder = ++order; db.Services.Add(s); }
        order = 0;
        foreach (var f in seed.Faqs)
        {
            db.Faqs.Add(new Faq
            {
                Question = f.Question, Answer = f.Answer, Category = f.Category, CreatedAt = now, SortOrder = ++order,
                ServiceId = f.ServiceSlug is { } slug ? seed.Services.FirstOrDefault(s => s.Slug == slug)?.Id : null,
            });
        }
        order = 0;
        foreach (var p in seed.Pages) { p.CreatedAt = now; p.SortOrder = ++order; db.Pages.Add(p); }
        foreach (var p in seed.Posts)
        {
            db.BlogPosts.Add(new BlogPost
            {
                Slug = p.Slug, Title = p.Title, Excerpt = p.Excerpt, Body = p.Body, Tags = p.Tags, Author = p.Author,
                SeoTitle = p.SeoTitle, SeoDescription = p.SeoDescription, PublishedAt = now.Date.AddDays(-p.DaysAgo), CreatedAt = now,
            });
        }
        await db.SaveChangesAsync(ct);
        log.LogInformation("Başlangıç içeriği yüklendi.");
    }

    /// <summary>Yerel geliştirme/demo: örnek sevkiyat ve talep.</summary>
    private async Task SeedDemoAsync(DateTime now, CancellationToken ct)
    {
        if (await db.Shipments.AnyAsync(ct)) return;
        var s = new Shipment
        {
            TrackingCode = "KTLDEMO2026", CustomerName = "Örnek Tekstil A.Ş.", Origin = "İstanbul", Destination = "Ankara",
            Status = ShipmentStatus.InTransit, EstimatedDelivery = now.Date.AddDays(1), CargoDescription = "12 palet tekstil ürünü", CreatedAt = now.AddDays(-1),
        };
        s.Events.Add(new ShipmentEvent { Status = ShipmentStatus.Received, Location = "İstanbul", Description = "Yük teslim alındı.", OccurredAt = now.AddHours(-26), CreatedAt = now });
        s.Events.Add(new ShipmentEvent { Status = ShipmentStatus.Preparing, Location = "İstanbul", Description = "Yükleme tamamlandı, araç hazırlanıyor.", OccurredAt = now.AddHours(-22), CreatedAt = now });
        s.Events.Add(new ShipmentEvent { Status = ShipmentStatus.InTransit, Location = "Bolu", Description = "Araç yolda.", OccurredAt = now.AddHours(-3), CreatedAt = now });
        db.Shipments.Add(s);
        db.Leads.Add(new Lead
        {
            Type = LeadType.Quote, FullName = "Ayşe Demir", Company = "Örnek Mobilya", Phone = "+905551112233", Email = "ayse@example.com",
            ServiceName = "Parsiyel Taşımacılık", Origin = "Bursa", Destination = "İzmir", CargoType = "Mobilya", Weight = "3 palet, ~1.200 kg",
            Message = "Haftalık düzenli sevkiyat için fiyat almak istiyoruz.", Consent = true, UtmSource = "google", CreatedAt = now.AddHours(-2),
        });
        await db.SaveChangesAsync(ct);
    }

    private class SeedFile
    {
        public Dictionary<string, string?> Settings { get; set; } = [];
        public List<HeroSlide> Slides { get; set; } = [];
        public List<Stat> Stats { get; set; } = [];
        public List<Feature> Features { get; set; } = [];
        public List<ProcessStep> Steps { get; set; } = [];
        public List<Service> Services { get; set; } = [];
        public List<SeedFaq> Faqs { get; set; } = [];
        public List<Page> Pages { get; set; } = [];
        public List<SeedPost> Posts { get; set; } = [];
    }

    private record SeedFaq(string Question, string Answer, string? Category, string? ServiceSlug);
    private record SeedPost(string Slug, string Title, string? Excerpt, string? Body, string? Tags, string? Author, int DaysAgo, string? SeoTitle, string? SeoDescription);
}
