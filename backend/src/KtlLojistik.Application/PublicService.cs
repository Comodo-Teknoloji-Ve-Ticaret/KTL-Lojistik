using Microsoft.EntityFrameworkCore;
using KtlLojistik.Domain;

namespace KtlLojistik.Application;

public record NavService(Guid Id, string Slug, string Title, string? Icon, string? Summary, Guid? ImageId);
public record PageLink(string Slug, string Title, bool ShowInFooter);
public record PostSummary(Guid Id, string Slug, string Title, string? Excerpt, Guid? CoverId, DateTime PublishedAt, string? Tags, string? Author);
public record SiteDto(Dictionary<string, string?> Settings, IReadOnlyList<NavService> Services, IReadOnlyList<Branch> Branches, IReadOnlyList<PageLink> Pages);
public record HomeDto(IReadOnlyList<HeroSlide> Slides, IReadOnlyList<Stat> Stats, IReadOnlyList<Feature> Features, IReadOnlyList<ProcessStep> Steps,
    IReadOnlyList<Service> Services, IReadOnlyList<Testimonial> Testimonials, IReadOnlyList<ClientLogo> Clients, IReadOnlyList<Faq> Faqs,
    IReadOnlyList<PostSummary> Posts);
public record ServicePageDto(Service Service, IReadOnlyList<Faq> Faqs, IReadOnlyList<NavService> Related);
public record PostPageDto(BlogPost Post, IReadOnlyList<PostSummary> Related);
public record SitemapEntry(string Path, DateTime? LastModified, string ChangeFrequency, double Priority);

/// <summary>Ziyaretçiye açık içerik. Yalnız yayındaki (IsActive) kayıtlar döner.</summary>
public class PublicService(IAppDbContext db, TimeProvider time)
{
    /// <summary>Sistem yolları: sabit sayfa kısa adı olarak kullanılamaz.</summary>
    public static readonly HashSet<string> ReservedPaths =
        ["hizmetler", "blog", "teklif-al", "iletisim", "sss", "yonetim", "api", "media", "assets", "sitemap-xml", "robots-txt", "llms-txt"];

    public async Task<SiteDto> SiteAsync(CancellationToken ct)
    {
        var settings = (await db.SiteSettings.AsNoTracking().ToListAsync(ct))
            .Where(s => SettingKeys.All.ContainsKey(s.Key) && !SettingKeys.Private.Contains(s.Key)).ToDictionary(s => s.Key, s => s.Value);
        var services = await db.Services.AsNoTracking().Where(s => s.IsActive).OrderBy(s => s.SortOrder)
            .Select(s => new NavService(s.Id, s.Slug, s.Title, s.Icon, s.Summary, s.ImageId)).ToListAsync(ct);
        var branches = await db.Branches.AsNoTracking().Where(b => b.IsActive).OrderByDescending(b => b.IsHeadquarters).ThenBy(b => b.SortOrder).ToListAsync(ct);
        var pages = await db.Pages.AsNoTracking().Where(p => p.IsActive).OrderBy(p => p.SortOrder)
            .Select(p => new PageLink(p.Slug, p.Title, p.ShowInFooter)).ToListAsync(ct);
        return new SiteDto(settings, services, branches, pages);
    }

    public async Task<HomeDto> HomeAsync(CancellationToken ct) => new(
        await Active(db.HeroSlides).ToListAsync(ct),
        await Active(db.Stats).ToListAsync(ct),
        await Active(db.Features).ToListAsync(ct),
        await Active(db.ProcessSteps).ToListAsync(ct),
        await Active(db.Services).Where(s => s.IsFeatured).ToListAsync(ct),
        await Active(db.Testimonials).ToListAsync(ct),
        await Active(db.ClientLogos).ToListAsync(ct),
        await Active(db.Faqs).Where(f => f.ShowOnHome).Take(8).ToListAsync(ct),
        await PostsQuery().Take(3).ToListAsync(ct));

    public async Task<IReadOnlyList<Service>> ServicesAsync(CancellationToken ct) => await Active(db.Services).ToListAsync(ct);

    public async Task<ServicePageDto> ServiceAsync(string slug, CancellationToken ct)
    {
        var s = await db.Services.AsNoTracking().FirstOrDefaultAsync(x => x.Slug == slug && x.IsActive, ct) ?? throw new NotFoundException("Hizmet bulunamadı.");
        var faqs = await Active(db.Faqs).Where(f => f.ServiceId == s.Id).ToListAsync(ct);
        var related = await db.Services.AsNoTracking().Where(x => x.IsActive && x.Id != s.Id).OrderBy(x => x.SortOrder).Take(3)
            .Select(x => new NavService(x.Id, x.Slug, x.Title, x.Icon, x.Summary, x.ImageId)).ToListAsync(ct);
        return new ServicePageDto(s, faqs, related);
    }

    public async Task<Paged<PostSummary>> PostsAsync(int? page, int? pageSize, CancellationToken ct)
    {
        var (p, size) = Paging.Clamp(page, pageSize ?? 9, 30);
        var q = PostsQuery();
        return new Paged<PostSummary>(await q.Skip((p - 1) * size).Take(size).ToListAsync(ct), await q.CountAsync(ct), p, size);
    }

    public async Task<PostPageDto> PostAsync(string slug, CancellationToken ct)
    {
        var now = time.GetUtcNow().UtcDateTime;
        var post = await db.BlogPosts.AsNoTracking().FirstOrDefaultAsync(x => x.Slug == slug && x.IsActive && x.PublishedAt <= now, ct)
                   ?? throw new NotFoundException("Yazı bulunamadı.");
        var related = await PostsQuery(exclude: post.Id).Take(3).ToListAsync(ct);
        return new PostPageDto(post, related);
    }

    public async Task<Page> PageAsync(string slug, CancellationToken ct) =>
        await db.Pages.AsNoTracking().FirstOrDefaultAsync(x => x.Slug == slug && x.IsActive, ct) ?? throw new NotFoundException("Sayfa bulunamadı.");

    public async Task<IReadOnlyList<Faq>> FaqsAsync(CancellationToken ct) => await Active(db.Faqs).ToListAsync(ct);

    public async Task<IReadOnlyList<SitemapEntry>> SitemapAsync(CancellationToken ct)
    {
        var list = new List<SitemapEntry>
        {
            new("/", null, "weekly", 1.0),
            new("/hizmetler", null, "monthly", 0.9),
            new("/teklif-al", null, "monthly", 0.9),
            new("/blog", null, "weekly", 0.7),
            new("/sss", null, "monthly", 0.6),
            new("/iletisim", null, "monthly", 0.8),
        };
        list.AddRange((await db.Services.AsNoTracking().Where(s => s.IsActive).OrderBy(s => s.SortOrder).Select(s => new { s.Slug, s.UpdatedAt, s.CreatedAt }).ToListAsync(ct))
            .Select(s => new SitemapEntry("/hizmetler/" + s.Slug, s.UpdatedAt ?? s.CreatedAt, "monthly", 0.9)));
        list.AddRange((await db.Pages.AsNoTracking().Where(s => s.IsActive).Select(s => new { s.Slug, s.UpdatedAt, s.CreatedAt }).ToListAsync(ct))
            .Select(s => new SitemapEntry("/" + s.Slug, s.UpdatedAt ?? s.CreatedAt, "yearly", 0.5)));
        list.AddRange((await PostsQuery().ToListAsync(ct)).Select(p => new SitemapEntry("/blog/" + p.Slug, p.PublishedAt, "monthly", 0.7)));
        return list;
    }

    /// <summary>Eski adres yönlendirmesi; bulunursa sayaç artar.</summary>
    public async Task<Redirect?> FindRedirectAsync(string path, CancellationToken ct)
    {
        var p = RedirectDefinition.NormalizePath(path);
        var r = await db.Redirects.FirstOrDefaultAsync(x => x.FromPath == p && x.IsActive, ct);
        if (r is null) return null;
        r.Hits++;
        await db.SaveChangesAsync(ct);
        return r;
    }

    /// <summary>Filtreler Select'ten önce uygulanmalı: kayıt (record) kurucusuna dönüştürülmüş satır EF tarafından SQL'e çevrilemez.</summary>
    private IQueryable<PostSummary> PostsQuery(Guid? exclude = null)
    {
        var now = time.GetUtcNow().UtcDateTime;
        var q = db.BlogPosts.AsNoTracking().Where(p => p.IsActive && p.PublishedAt <= now);
        if (exclude is { } id) q = q.Where(p => p.Id != id);
        return q.OrderByDescending(p => p.PublishedAt)
            .Select(p => new PostSummary(p.Id, p.Slug, p.Title, p.Excerpt, p.CoverId, p.PublishedAt, p.Tags, p.Author));
    }

    private static IQueryable<T> Active<T>(DbSet<T> set) where T : ContentEntity =>
        set.AsNoTracking().Where(x => x.IsActive).OrderBy(x => x.SortOrder).ThenBy(x => x.CreatedAt);
}
