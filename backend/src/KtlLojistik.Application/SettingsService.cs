using Microsoft.EntityFrameworkCore;
using KtlLojistik.Domain;

namespace KtlLojistik.Application;

public enum SettingKind { Text, LongText, Url, Email, Phone, Media, Bool, Number, Code }

/// <summary>Panelden değiştirilebilen site ayarlarının beyaz listesi. Listede olmayan anahtar kaydedilmez.</summary>
public static class SettingKeys
{
    public static readonly IReadOnlyDictionary<string, SettingKind> All = new Dictionary<string, SettingKind>
    {
        ["company.name"] = SettingKind.Text,
        ["company.legalName"] = SettingKind.Text,
        ["company.slogan"] = SettingKind.Text,
        ["company.description"] = SettingKind.LongText,
        ["company.foundedYear"] = SettingKind.Number,
        ["company.taxOffice"] = SettingKind.Text,
        ["company.taxNumber"] = SettingKind.Text,
        ["brand.logoId"] = SettingKind.Media,
        ["brand.logoLightId"] = SettingKind.Media,
        ["contact.phone"] = SettingKind.Phone,
        ["contact.phone2"] = SettingKind.Phone,
        ["contact.whatsapp"] = SettingKind.Phone,
        ["contact.email"] = SettingKind.Email,
        ["contact.address"] = SettingKind.LongText,
        ["contact.city"] = SettingKind.Text,
        ["contact.district"] = SettingKind.Text,
        ["contact.postalCode"] = SettingKind.Text,
        ["contact.mapUrl"] = SettingKind.Url,
        ["contact.hours"] = SettingKind.Text,
        ["contact.whatsappMessage"] = SettingKind.Text,
        ["social.instagram"] = SettingKind.Url,
        ["social.linkedin"] = SettingKind.Url,
        ["social.facebook"] = SettingKind.Url,
        ["social.x"] = SettingKind.Url,
        ["social.youtube"] = SettingKind.Url,
        ["seo.siteUrl"] = SettingKind.Url,
        ["seo.defaultTitle"] = SettingKind.Text,
        ["seo.titleSuffix"] = SettingKind.Text,
        ["seo.defaultDescription"] = SettingKind.LongText,
        ["seo.keywords"] = SettingKind.LongText,
        ["seo.ogImageId"] = SettingKind.Media,
        ["seo.googleVerification"] = SettingKind.Code,
        ["seo.bingVerification"] = SettingKind.Code,
        ["seo.yandexVerification"] = SettingKind.Code,
        ["seo.allowAiCrawlers"] = SettingKind.Bool,
        ["geo.region"] = SettingKind.Text,
        ["geo.placename"] = SettingKind.Text,
        ["geo.latitude"] = SettingKind.Number,
        ["geo.longitude"] = SettingKind.Number,
        ["geo.areaServed"] = SettingKind.LongText,
        ["analytics.gaId"] = SettingKind.Code,
        ["analytics.gtmId"] = SettingKind.Code,
        ["analytics.metaPixelId"] = SettingKind.Code,
        ["home.servicesTitle"] = SettingKind.Text,
        ["home.servicesText"] = SettingKind.LongText,
        ["home.featuresTitle"] = SettingKind.Text,
        ["home.featuresText"] = SettingKind.LongText,
        ["home.processTitle"] = SettingKind.Text,
        ["home.aboutTitle"] = SettingKind.Text,
        ["home.aboutText"] = SettingKind.LongText,
        ["home.aboutImageId"] = SettingKind.Media,
        ["home.ctaTitle"] = SettingKind.Text,
        ["home.ctaText"] = SettingKind.LongText,
        ["home.ctaImageId"] = SettingKind.Media,
        ["quote.title"] = SettingKind.Text,
        ["quote.text"] = SettingKind.LongText,
        ["quote.responseTime"] = SettingKind.Text,
        ["quote.successText"] = SettingKind.LongText,
        ["notify.leadEmails"] = SettingKind.Text,
        ["legal.kvkkPageSlug"] = SettingKind.Text,
        ["legal.cookieText"] = SettingKind.LongText,
    };

    /// <summary>Yalnız panelde görünen (herkese açık API'de verilmeyen) ayarlar.</summary>
    public static readonly HashSet<string> Private = ["notify.leadEmails", "company.taxNumber"];
}

public class SettingsService(IAppDbContext db, AccessGuard guard, IContentCache cache)
{
    public async Task<Dictionary<string, string?>> GetAllAsync(CancellationToken ct) =>
        (await db.SiteSettings.AsNoTracking().ToListAsync(ct))
            .Where(s => SettingKeys.All.ContainsKey(s.Key)).ToDictionary(s => s.Key, s => s.Value);

    public async Task<Dictionary<string, string?>> SaveAsync(SaveSettingsRequest req, CancellationToken ct)
    {
        if (req.Values is null or { Count: > 200 }) throw new BadRequestException("Ayar listesi geçersiz.");
        var existing = await db.SiteSettings.ToDictionaryAsync(s => s.Key, ct);
        var changed = new List<string>();
        var errors = new Dictionary<string, string[]>();
        foreach (var (key, raw) in req.Values)
        {
            if (!SettingKeys.All.TryGetValue(key, out var kind)) continue;
            string? value;
            try { value = Normalize(kind, raw); }
            catch (BadRequestException ex) { errors[key] = [ex.Message]; continue; }

            if (existing.TryGetValue(key, out var s))
            {
                if (s.Value == value) continue;
                s.Value = value;
                s.UpdatedAt = guard.Now;
                s.UpdatedBy = guard.UserId;
            }
            else db.SiteSettings.Add(new SiteSetting { Key = key, Value = value, UpdatedAt = guard.Now, UpdatedBy = guard.UserId });
            changed.Add(key);
        }
        if (errors.Count > 0) throw new BadRequestException("Bazı ayarlar geçersiz: " + string.Join(", ", errors.Keys), errors);
        if (changed.Count > 0)
        {
            guard.Audit("settings.updated", "Settings", null, string.Join(", ", changed));
            await db.SaveChangesAsync(ct);
            cache.Invalidate();
        }
        return await GetAllAsync(ct);
    }

    private static string? Normalize(SettingKind kind, string? raw) => kind switch
    {
        SettingKind.LongText => Text.Clean(raw, 4000),
        SettingKind.Url => Text.Url(raw),
        SettingKind.Email => Text.Email(raw),
        SettingKind.Phone => Text.Phone(raw),
        SettingKind.Media => string.IsNullOrWhiteSpace(raw) ? null : Guid.TryParse(raw, out var g) ? g.ToString() : throw new BadRequestException("Görsel seçimi geçersiz."),
        SettingKind.Bool => raw is "true" or "false" ? raw : null,
        SettingKind.Number => string.IsNullOrWhiteSpace(raw) ? null
            : double.TryParse(raw.Replace(',', '.'), System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out var d)
                ? d.ToString(System.Globalization.CultureInfo.InvariantCulture) : throw new BadRequestException("Sayı geçersiz."),
        // Doğrulama/analitik kimlikleri: yalnız harf, rakam, - _ . (HTML'e enjekte edilemesin).
        SettingKind.Code => Text.Clean(raw, 120) is { } v ? (v.All(c => char.IsAsciiLetterOrDigit(c) || c is '-' or '_' or '.') ? v : throw new BadRequestException("Yalnız harf, rakam ve - _ . kullanılabilir.")) : null,
        _ => Text.Clean(raw, 300),
    };
}

public class MediaService(IAppDbContext db, AccessGuard guard, IContentCache cache)
{
    public const long MaxBytes = 8 * 1024 * 1024;

    public static MediaDto ToDto(MediaFile m) => new(m.Id, m.FileName, m.ContentType, m.Size, m.Width, m.Height, m.Alt, m.CreatedAt, $"/api/media/{m.Id}");

    public async Task<Paged<MediaDto>> ListAsync(string? q, int? page, int? pageSize, CancellationToken ct)
    {
        var (p, size) = Paging.Clamp(page, pageSize, 120);
        var query = db.Media.AsNoTracking();
        if (Text.Clean(q, 100) is { } term) query = query.Where(m => m.FileName.Contains(term) || (m.Alt != null && m.Alt.Contains(term)));
        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(m => m.CreatedAt).Skip((p - 1) * size).Take(size)
            .Select(m => new MediaDto(m.Id, m.FileName, m.ContentType, m.Size, m.Width, m.Height, m.Alt, m.CreatedAt, "/api/media/" + m.Id))
            .ToListAsync(ct);
        return new Paged<MediaDto>(items, total, p, size);
    }

    public async Task<MediaDto> UploadAsync(MediaUpload upload, CancellationToken ct)
    {
        if (upload.Length is <= 0 or > MaxBytes) throw new BadRequestException("Görsel en fazla 8 MB olabilir.");
        using var ms = new MemoryStream();
        await upload.Content.CopyToAsync(ms, ct);
        var bytes = ms.ToArray();
        if (bytes.Length > MaxBytes) throw new BadRequestException("Görsel en fazla 8 MB olabilir.");
        // Uzantıya ya da tarayıcının söylediği türe değil, dosyanın ilk baytlarına bakılır (SVG/HTML kabul edilmez).
        var type = Sniff(bytes) ?? throw new BadRequestException("Yalnız JPG, PNG, WebP, AVIF veya GIF görsel yüklenebilir.");
        var hash = Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(bytes));

        var dup = await db.Media.AsNoTracking().Where(m => m.Sha256 == hash)
            .Select(m => new MediaDto(m.Id, m.FileName, m.ContentType, m.Size, m.Width, m.Height, m.Alt, m.CreatedAt, "/api/media/" + m.Id))
            .FirstOrDefaultAsync(ct);
        if (dup is not null) return dup;

        var name = Path.GetFileNameWithoutExtension(upload.FileName ?? "gorsel");
        var file = new MediaFile
        {
            FileName = (Text.Slug(name) is { Length: > 0 } s ? s : "gorsel") + Extension(type),
            ContentType = type,
            Size = bytes.Length,
            Width = Math.Clamp(upload.Width, 0, 20000),
            Height = Math.Clamp(upload.Height, 0, 20000),
            Alt = Text.Clean(upload.Alt, 200),
            Sha256 = hash,
            Data = bytes,
            UploadedBy = guard.UserId,
            CreatedAt = guard.Now,
        };
        db.Media.Add(file);
        guard.Audit("media.uploaded", "Media", file.Id, $"{file.FileName} ({file.Size / 1024} KB)");
        await db.SaveChangesAsync(ct);
        return ToDto(file);
    }

    public async Task<MediaDto> UpdateAsync(Guid id, UpdateMediaRequest req, CancellationToken ct)
    {
        var m = await db.Media.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Görsel bulunamadı.");
        m.Alt = Text.Clean(req.Alt, 200);
        m.UpdatedAt = guard.Now;
        guard.Audit("media.updated", "Media", id, m.Alt);
        await db.SaveChangesAsync(ct);
        cache.Invalidate();
        return ToDto(m);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        var used = await UsageAsync(id, ct);
        if (used.Count > 0) throw new ConflictException("Görsel kullanımda: " + string.Join(", ", used.Take(5)) + ". Önce bu kayıtlardan kaldırın.");
        var deleted = await db.Media.Where(m => m.Id == id).ExecuteDeleteAsync(ct);
        if (deleted == 0) throw new NotFoundException("Görsel bulunamadı.");
        guard.Audit("media.deleted", "Media", id);
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Görselin hangi kayıtlarda kullanıldığı (silmeden önce uyarmak için).</summary>
    public async Task<List<string>> UsageAsync(Guid id, CancellationToken ct)
    {
        var s = id.ToString();
        var list = new List<string>();
        list.AddRange((await db.HeroSlides.Where(x => x.ImageId == id).Select(x => x.Title).ToListAsync(ct)).Select(t => "Slayt: " + t));
        list.AddRange((await db.Services.Where(x => x.ImageId == id).Select(x => x.Title).ToListAsync(ct)).Select(t => "Hizmet: " + t));
        list.AddRange((await db.BlogPosts.Where(x => x.CoverId == id).Select(x => x.Title).ToListAsync(ct)).Select(t => "Yazı: " + t));
        list.AddRange((await db.Pages.Where(x => x.ImageId == id).Select(x => x.Title).ToListAsync(ct)).Select(t => "Sayfa: " + t));
        list.AddRange((await db.Testimonials.Where(x => x.ImageId == id).Select(x => x.Name).ToListAsync(ct)).Select(t => "Yorum: " + t));
        list.AddRange((await db.ClientLogos.Where(x => x.ImageId == id).Select(x => x.Name).ToListAsync(ct)).Select(t => "Referans: " + t));
        list.AddRange((await db.SiteSettings.Where(x => x.Value == s).Select(x => x.Key).ToListAsync(ct)).Select(k => "Ayar: " + k));
        return list;
    }

    public static string? Sniff(byte[] b)
    {
        if (b.Length < 12) return null;
        if (b[0] == 0xFF && b[1] == 0xD8 && b[2] == 0xFF) return "image/jpeg";
        if (b[0] == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47) return "image/png";
        if (b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F' && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return "image/webp";
        if (b[0] == 'G' && b[1] == 'I' && b[2] == 'F' && b[3] == '8') return "image/gif";
        if (b[4] == 'f' && b[5] == 't' && b[6] == 'y' && b[7] == 'p' && b[8] == 'a' && b[9] == 'v' && b[10] == 'i' && b[11] is (byte)'f' or (byte)'s') return "image/avif";
        return null;
    }

    private static string Extension(string type) => type switch
    {
        "image/jpeg" => ".jpg", "image/png" => ".png", "image/webp" => ".webp", "image/gif" => ".gif", "image/avif" => ".avif", _ => "",
    };
}

public class AuditService(IAppDbContext db)
{
    public async Task<Paged<AuditLog>> ListAsync(string? q, int? page, int? pageSize, CancellationToken ct)
    {
        var (p, size) = Paging.Clamp(page, pageSize);
        var query = db.AuditLogs.AsNoTracking();
        if (Text.Clean(q, 100) is { } term)
            query = query.Where(a => a.Action.Contains(term) || (a.UserName != null && a.UserName.Contains(term)) || (a.Details != null && a.Details.Contains(term)) || (a.Ip != null && a.Ip.Contains(term)));
        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(a => a.Id).Skip((p - 1) * size).Take(size).ToListAsync(ct);
        return new Paged<AuditLog>(items, total, p, size);
    }
}
