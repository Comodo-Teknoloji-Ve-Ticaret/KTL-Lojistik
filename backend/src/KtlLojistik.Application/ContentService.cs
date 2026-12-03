using Microsoft.EntityFrameworkCore;
using KtlLojistik.Domain;

namespace KtlLojistik.Application;

/// <summary>
/// Bir içerik türünün kuralları: hangi alanlar panelden değişebilir, nasıl doğrulanır.
/// Gelen gövde aynı tür olarak okunur; yalnız burada kopyalanan alanlar kayda geçer (Id, tarih vb. istemciden alınmaz).
/// </summary>
public abstract class ContentDefinition<T> where T : ContentEntity
{
    public abstract string Entity { get; }
    public abstract void Apply(T target, T input);
    /// <summary>Benzersiz kısa ad (slug) taşıyan türler için.</summary>
    public virtual Func<T, string>? Slug => null;
    public virtual IQueryable<T> Order(IQueryable<T> q) => q.OrderBy(x => x.SortOrder).ThenBy(x => x.CreatedAt);
}

public class ContentService<T>(IAppDbContext db, AccessGuard guard, ContentDefinition<T> def, IContentCache cache) where T : ContentEntity, new()
{
    public async Task<IReadOnlyList<T>> ListAsync(CancellationToken ct) => await def.Order(db.Set<T>().AsNoTracking()).ToListAsync(ct);

    public async Task<T> GetAsync(Guid id, CancellationToken ct) =>
        await db.Set<T>().AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException();

    public async Task<T> SaveAsync(Guid? id, T input, CancellationToken ct)
    {
        T entity;
        if (id is { } existing)
        {
            entity = await db.Set<T>().FirstOrDefaultAsync(x => x.Id == existing, ct) ?? throw new NotFoundException();
            entity.UpdatedAt = guard.Now;
        }
        else
        {
            entity = new T { CreatedAt = guard.Now };
            entity.SortOrder = (await db.Set<T>().MaxAsync(x => (int?)x.SortOrder, ct) ?? 0) + 1;
            db.Set<T>().Add(entity);
        }
        def.Apply(entity, input);
        entity.IsActive = input.IsActive;

        if (def.Slug is { } slugOf)
        {
            var slug = slugOf(entity);
            if (string.IsNullOrEmpty(slug)) throw new BadRequestException("Kısa ad (URL) üretilemedi; başlığı kontrol edin.");
            var others = await db.Set<T>().AsNoTracking().Where(x => x.Id != entity.Id).ToListAsync(ct);
            if (others.Any(o => slugOf(o) == slug)) throw new ConflictException($"\"{slug}\" adresi başka bir kayıtta kullanılıyor.");
        }

        guard.Audit(id is null ? $"{def.Entity}.created" : $"{def.Entity}.updated", def.Entity, entity.Id, Describe(entity));
        await db.SaveChangesAsync(ct);
        cache.Invalidate();
        return entity;
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        var entity = await db.Set<T>().FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException();
        db.Set<T>().Remove(entity);
        guard.Audit($"{def.Entity}.deleted", def.Entity, id, Describe(entity));
        await db.SaveChangesAsync(ct);
        cache.Invalidate();
    }

    public async Task ReorderAsync(ReorderRequest req, CancellationToken ct)
    {
        if (req.Ids is not { Count: > 0 and <= 1000 }) throw new BadRequestException("Sıralama listesi geçersiz.");
        var items = await db.Set<T>().Where(x => req.Ids.Contains(x.Id)).ToListAsync(ct);
        foreach (var item in items) item.SortOrder = req.Ids.IndexOf(item.Id) + 1;
        guard.Audit($"{def.Entity}.reordered", def.Entity);
        await db.SaveChangesAsync(ct);
        cache.Invalidate();
    }

    private static string? Describe(T e) => e switch
    {
        Service s => s.Title, BlogPost p => p.Title, Page p => p.Title, HeroSlide h => h.Title, Faq f => f.Question,
        Branch b => b.Name, Testimonial t => t.Name, ClientLogo c => c.Name, Stat s => s.Label, Feature f => f.Title,
        ProcessStep p => p.Title, Redirect r => $"{r.FromPath} → {r.ToPath}", _ => null,
    };
}

// ---------------- Tür tanımları ----------------

public class HeroSlideDefinition : ContentDefinition<HeroSlide>
{
    public override string Entity => "HeroSlide";
    public override void Apply(HeroSlide t, HeroSlide i)
    {
        t.Eyebrow = Text.Clean(i.Eyebrow, 80);
        t.Title = Text.Required(i.Title, 160, "Başlık");
        t.Subtitle = Text.Clean(i.Subtitle, 400);
        t.ImageId = i.ImageId;
        t.CtaText = Text.Clean(i.CtaText, 40);
        t.CtaUrl = Text.Url(i.CtaUrl);
        t.Cta2Text = Text.Clean(i.Cta2Text, 40);
        t.Cta2Url = Text.Url(i.Cta2Url);
    }
}

public class ServiceDefinition : ContentDefinition<Service>
{
    public override string Entity => "Service";
    public override Func<Service, string> Slug => s => s.Slug;
    public override void Apply(Service t, Service i)
    {
        t.Title = Text.Required(i.Title, 120, "Başlık");
        t.Slug = Text.Slug(string.IsNullOrWhiteSpace(i.Slug) ? t.Title : i.Slug);
        t.Summary = Text.Clean(i.Summary, 400);
        t.Body = Text.Clean(i.Body, 20000);
        t.Icon = Text.Icon(i.Icon);
        t.ImageId = i.ImageId;
        t.Highlights = Text.Clean(i.Highlights, 2000);
        t.IsFeatured = i.IsFeatured;
        t.SeoTitle = Text.Clean(i.SeoTitle, 70);
        t.SeoDescription = Text.Clean(i.SeoDescription, 170);
    }
}

public class StatDefinition : ContentDefinition<Stat>
{
    public override string Entity => "Stat";
    public override void Apply(Stat t, Stat i)
    {
        t.Label = Text.Required(i.Label, 80, "Etiket");
        t.Value = Text.Required(i.Value, 20, "Değer");
        t.Suffix = Text.Clean(i.Suffix, 10);
        t.Icon = Text.Icon(i.Icon);
    }
}

public class FeatureDefinition : ContentDefinition<Feature>
{
    public override string Entity => "Feature";
    public override void Apply(Feature t, Feature i)
    {
        t.Title = Text.Required(i.Title, 100, "Başlık");
        t.Description = Text.Clean(i.Description, 400);
        t.Icon = Text.Icon(i.Icon);
    }
}

public class ProcessStepDefinition : ContentDefinition<ProcessStep>
{
    public override string Entity => "ProcessStep";
    public override void Apply(ProcessStep t, ProcessStep i)
    {
        t.Title = Text.Required(i.Title, 100, "Başlık");
        t.Description = Text.Clean(i.Description, 400);
        t.Icon = Text.Icon(i.Icon);
    }
}

public class TestimonialDefinition : ContentDefinition<Testimonial>
{
    public override string Entity => "Testimonial";
    public override void Apply(Testimonial t, Testimonial i)
    {
        t.Name = Text.Required(i.Name, 100, "Ad");
        t.Company = Text.Clean(i.Company, 120);
        t.Text = Text.Required(i.Text, 1000, "Yorum");
        t.Rating = Math.Clamp(i.Rating, 1, 5);
        t.ImageId = i.ImageId;
    }
}

public class ClientLogoDefinition : ContentDefinition<ClientLogo>
{
    public override string Entity => "ClientLogo";
    public override void Apply(ClientLogo t, ClientLogo i)
    {
        t.Name = Text.Required(i.Name, 100, "Firma adı");
        t.ImageId = i.ImageId;
        t.Url = Text.Url(i.Url);
    }
}

public class FaqDefinition : ContentDefinition<Faq>
{
    public override string Entity => "Faq";
    public override void Apply(Faq t, Faq i)
    {
        t.Question = Text.Required(i.Question, 250, "Soru");
        t.Answer = Text.Required(i.Answer, 3000, "Cevap");
        t.Category = Text.Clean(i.Category, 60);
        t.ServiceId = i.ServiceId;
        t.ShowOnHome = i.ShowOnHome;
    }
}

public class BlogPostDefinition : ContentDefinition<BlogPost>
{
    public override string Entity => "BlogPost";
    public override Func<BlogPost, string> Slug => s => s.Slug;
    public override IQueryable<BlogPost> Order(IQueryable<BlogPost> q) => q.OrderByDescending(x => x.PublishedAt);
    public override void Apply(BlogPost t, BlogPost i)
    {
        t.Title = Text.Required(i.Title, 160, "Başlık");
        t.Slug = Text.Slug(string.IsNullOrWhiteSpace(i.Slug) ? t.Title : i.Slug);
        t.Excerpt = Text.Clean(i.Excerpt, 400);
        t.Body = Text.Clean(i.Body, 60000);
        t.CoverId = i.CoverId;
        t.Tags = Text.Clean(i.Tags, 200);
        t.Author = Text.Clean(i.Author, 100);
        t.PublishedAt = i.PublishedAt == default ? DateTime.UtcNow : DateTime.SpecifyKind(i.PublishedAt, DateTimeKind.Utc);
        t.SeoTitle = Text.Clean(i.SeoTitle, 70);
        t.SeoDescription = Text.Clean(i.SeoDescription, 170);
    }
}

public class PageDefinition : ContentDefinition<Page>
{
    public override string Entity => "Page";
    public override Func<Page, string> Slug => s => s.Slug;
    public override void Apply(Page t, Page i)
    {
        t.Title = Text.Required(i.Title, 120, "Başlık");
        t.Slug = Text.Slug(string.IsNullOrWhiteSpace(i.Slug) ? t.Title : i.Slug);
        if (PublicService.ReservedPaths.Contains(t.Slug)) throw new BadRequestException($"\"{t.Slug}\" adresi sistemde ayrılmış, başka bir ad seçin.");
        t.Subtitle = Text.Clean(i.Subtitle, 300);
        t.Body = Text.Clean(i.Body, 60000);
        t.ImageId = i.ImageId;
        t.ShowInFooter = i.ShowInFooter;
        t.SeoTitle = Text.Clean(i.SeoTitle, 70);
        t.SeoDescription = Text.Clean(i.SeoDescription, 170);
    }
}

public class BranchDefinition : ContentDefinition<Branch>
{
    public override string Entity => "Branch";
    public override void Apply(Branch t, Branch i)
    {
        t.Name = Text.Required(i.Name, 100, "Şube adı");
        t.City = Text.Clean(i.City, 60);
        t.Address = Text.Clean(i.Address, 300);
        t.Phone = Text.Phone(i.Phone);
        t.Email = Text.Email(i.Email);
        t.Latitude = i.Latitude is >= -90 and <= 90 ? i.Latitude : null;
        t.Longitude = i.Longitude is >= -180 and <= 180 ? i.Longitude : null;
        t.WorkingHours = Text.Clean(i.WorkingHours, 120);
        t.IsHeadquarters = i.IsHeadquarters;
    }
}

public class RedirectDefinition : ContentDefinition<Redirect>
{
    public override string Entity => "Redirect";
    public override Func<Redirect, string> Slug => r => r.FromPath;
    public override void Apply(Redirect t, Redirect i)
    {
        t.FromPath = NormalizePath(Text.Required(i.FromPath, 300, "Eski adres"));
        t.ToPath = Text.Url(Text.Required(i.ToPath, 300, "Yeni adres"), "Yeni adres")!;
        if (t.FromPath == t.ToPath) throw new BadRequestException("Eski ve yeni adres aynı olamaz.");
        t.IsPermanent = i.IsPermanent;
    }

    public static string NormalizePath(string p)
    {
        if (Uri.TryCreate(p, UriKind.Absolute, out var u) && u.Scheme is "http" or "https") p = u.PathAndQuery;
        if (!p.StartsWith('/')) p = "/" + p;
        p = p.Length > 1 ? p.TrimEnd('/') : p;
        return p.ToLowerInvariant();
    }
}
