using System.Globalization;
using System.Text;
using Microsoft.EntityFrameworkCore;
using KtlLojistik.Domain;

namespace KtlLojistik.Application;

public interface IAppDbContext
{
    DbSet<User> Users { get; }
    DbSet<RefreshToken> RefreshTokens { get; }
    DbSet<AuditLog> AuditLogs { get; }
    DbSet<SiteSetting> SiteSettings { get; }
    DbSet<MediaFile> Media { get; }
    DbSet<HeroSlide> HeroSlides { get; }
    DbSet<Service> Services { get; }
    DbSet<Stat> Stats { get; }
    DbSet<Feature> Features { get; }
    DbSet<ProcessStep> ProcessSteps { get; }
    DbSet<Testimonial> Testimonials { get; }
    DbSet<ClientLogo> ClientLogos { get; }
    DbSet<Faq> Faqs { get; }
    DbSet<BlogPost> BlogPosts { get; }
    DbSet<Page> Pages { get; }
    DbSet<Branch> Branches { get; }
    DbSet<Redirect> Redirects { get; }
    DbSet<Lead> Leads { get; }
    DbSet<Shipment> Shipments { get; }
    DbSet<ShipmentEvent> ShipmentEvents { get; }
    DbSet<TEntity> Set<TEntity>() where TEntity : class;
    Task<int> SaveChangesAsync(CancellationToken ct = default);
}

public interface ICurrentUser
{
    Guid? Id { get; }
    string? UserName { get; }
    UserRole? Role { get; }
    string? Ip { get; }
    string? UserAgent { get; }
}

public interface IPasswordHasher
{
    string Hash(string password);
    bool Verify(string hash, string password);
}

public interface ITokenService
{
    (string Token, DateTime ExpiresAt) CreateAccessToken(User user);
    string NewRefreshToken();
    string HashToken(string raw);
    TimeSpan RefreshLifetime { get; }
}

/// <summary>Gizli değerleri (2FA anahtarı, giriş ara anahtarı) şifreler. Altyapıda ASP.NET Data Protection.</summary>
public interface ISecretProtector
{
    string Protect(string purpose, string value);
    string? Unprotect(string purpose, string? value);
    string ProtectTimed(string purpose, string value, TimeSpan lifetime);
    string? UnprotectTimed(string purpose, string? value);
}

public interface ITotpService
{
    string NewSecret();
    /// <summary>Kod geçerliyse kullanılan zaman adımını döner (tekrar kullanım kontrolü için).</summary>
    long? Verify(string base32Secret, string? code, long lastUsedStep);
    string OtpAuthUri(string base32Secret, string account, string issuer);
}

/// <summary>Yeni talep bildirimi (e-posta). Yapılandırılmamışsa sessizce atlanır.</summary>
public interface ILeadNotifier
{
    Task NotifyAsync(Lead lead, CancellationToken ct);
}

/// <summary>Herkese açık içerik önbelleğini boşaltır (içerik değişince).</summary>
public interface IContentCache
{
    void Invalidate();
}

// ---------- Hatalar (API katmanı HTTP durum kodlarına çevirir) ----------

public class AppException(string message) : Exception(message);
public class NotFoundException(string message = "Kayıt bulunamadı.") : AppException(message);
public class ForbiddenException(string message = "Bu işlem için yetkiniz yok.") : AppException(message);
public class UnauthorizedException(string message = "Oturum geçersiz.") : AppException(message);
public class ConflictException(string message) : AppException(message);
public class BadRequestException(string message, IDictionary<string, string[]>? errors = null) : AppException(message)
{
    public IDictionary<string, string[]>? Errors { get; } = errors;
}

public record Paged<T>(IReadOnlyList<T> Items, int Total, int Page, int PageSize);

public static class Paging
{
    public static (int Page, int Size) Clamp(int? page, int? size, int max = 200) =>
        (Math.Max(1, page ?? 1), Math.Clamp(size ?? 25, 1, max));
}

/// <summary>Kayıt sahipliği, saat ve işlem kaydı.</summary>
public class AccessGuard(IAppDbContext db, ICurrentUser me, TimeProvider time)
{
    public Guid UserId => me.Id ?? throw new UnauthorizedException();
    public UserRole Role => me.Role ?? throw new UnauthorizedException();
    public DateTime Now => time.GetUtcNow().UtcDateTime;

    /// <summary>Kaydı bağlama ekler; çağıran SaveChanges ile birlikte yazar.</summary>
    public void Audit(string action, string? entity = null, object? entityId = null, string? details = null) =>
        db.AuditLogs.Add(new AuditLog
        {
            CreatedAt = Now,
            UserId = me.Id,
            UserName = me.UserName,
            Action = action,
            Entity = entity,
            EntityId = entityId?.ToString(),
            Details = details is { Length: > 2000 } ? details[..2000] : details,
            Ip = me.Ip,
        });
}

public static class Text
{
    public static string? Clean(string? s, int max)
    {
        if (string.IsNullOrWhiteSpace(s)) return null;
        s = s.Trim().Replace("\0", "");
        return s.Length > max ? s[..max] : s;
    }

    public static string Required(string? s, int max, string field)
    {
        var v = Clean(s, max);
        return v ?? throw new BadRequestException($"{field} zorunludur.", new Dictionary<string, string[]> { [field] = [$"{field} zorunludur."] });
    }

    public static string? Email(string? s)
    {
        var v = Clean(s, 254)?.ToLowerInvariant();
        if (v is null) return null;
        var at = v.IndexOf('@');
        if (at < 1 || at != v.LastIndexOf('@') || v.IndexOf('.', at) < at + 2 || v.EndsWith('.') || v.Any(char.IsWhiteSpace))
            throw new BadRequestException("Geçersiz e-posta adresi.");
        return v;
    }

    /// <summary>Türkiye telefonu (+90...) veya uluslararası numara; yalnız rakam ve baştaki + kalır.</summary>
    public static string? Phone(string? s)
    {
        if (string.IsNullOrWhiteSpace(s)) return null;
        var digits = new string(s.Where(char.IsDigit).ToArray());
        if (digits.StartsWith("00")) digits = digits[2..];
        else if (digits.StartsWith('0') && digits.Length == 11) digits = "90" + digits[1..];
        else if (digits.Length == 10 && digits[0] == '5') digits = "90" + digits;
        if (digits.Length is < 10 or > 15) throw new BadRequestException("Geçersiz telefon numarası.");
        return "+" + digits;
    }

    /// <summary>Yalnız site içi yol (/...) veya http(s)/tel/mailto adresi kabul edilir; javascript: vb. reddedilir.</summary>
    public static string? Url(string? s, string field = "Bağlantı")
    {
        var v = Clean(s, 500);
        if (v is null) return null;
        if (v.StartsWith('/') && !v.StartsWith("//")) return v;
        if (v.StartsWith('#')) return v;
        if (Uri.TryCreate(v, UriKind.Absolute, out var u) && u.Scheme is "http" or "https" or "tel" or "mailto") return v;
        throw new BadRequestException($"{field} geçersiz. Site içi yol (/teklif-al) veya https:// ile başlayan adres girin.");
    }

    /// <summary>Türkçe karakterleri dönüştürerek URL uyumlu kısa ad üretir: "Gümrük İşlemleri" → "gumruk-islemleri".</summary>
    public static string Slug(string? s)
    {
        if (string.IsNullOrWhiteSpace(s)) return "";
        var map = new Dictionary<char, string> { ['ç'] = "c", ['ğ'] = "g", ['ı'] = "i", ['İ'] = "i", ['ö'] = "o", ['ş'] = "s", ['ü'] = "u", ['Ç'] = "c", ['Ğ'] = "g", ['Ö'] = "o", ['Ş'] = "s", ['Ü'] = "u" };
        var sb = new StringBuilder();
        foreach (var ch in s.Trim())
        {
            if (map.TryGetValue(ch, out var r)) sb.Append(r);
            else sb.Append(char.ToLowerInvariant(ch));
        }
        var norm = sb.ToString().Normalize(NormalizationForm.FormD);
        var outSb = new StringBuilder();
        var dash = false;
        foreach (var ch in norm)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(ch) == UnicodeCategory.NonSpacingMark) continue;
            if (char.IsAsciiLetterOrDigit(ch)) { outSb.Append(ch); dash = false; }
            else if (!dash && outSb.Length > 0) { outSb.Append('-'); dash = true; }
        }
        var slug = outSb.ToString().Trim('-');
        return slug.Length > 120 ? slug[..120].Trim('-') : slug;
    }

    public static string Icon(string? s) => Clean(s, 40) is { } v && v.All(c => char.IsAsciiLetterOrDigit(c)) ? v : "LocalShipping";
}
