namespace KtlLojistik.Domain;

/// <summary>
/// Panel rolleri. Yönetici her şeyi; Editör site içeriği + talepler + sevkiyatlar; Satış yalnız talepler ve sevkiyatlar.
/// </summary>
public enum UserRole { Admin = 1, Editor = 2, Sales = 3 }

public enum LeadType { Quote = 1, Contact = 2, Callback = 3 }

public enum LeadStatus { New = 1, Contacted = 2, Offered = 3, Won = 4, Lost = 5, Spam = 6 }

public enum ShipmentStatus { Received = 1, Preparing = 2, InTransit = 3, Customs = 4, OutForDelivery = 5, Delivered = 6, Cancelled = 7 }

public abstract class Entity
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}

/// <summary>Panelden sıralanıp yayından kaldırılabilen içerik kaydı.</summary>
public abstract class ContentEntity : Entity
{
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

// ---------------- Güvenlik ----------------

public class User : Entity
{
    public required string UserName { get; set; }
    public required string FullName { get; set; }
    public string? Email { get; set; }
    public required string PasswordHash { get; set; }
    public UserRole Role { get; set; }
    public bool IsActive { get; set; } = true;
    /// <summary>Şifre/rol/2FA değişince yenilenir; eski erişim anahtarları anında geçersiz olur.</summary>
    public string SecurityStamp { get; set; } = Guid.NewGuid().ToString("N");
    public int FailedLoginCount { get; set; }
    public DateTime? LockoutEnd { get; set; }
    public DateTime? LastLoginAt { get; set; }
    public bool MustChangePassword { get; set; }
    /// <summary>İki adımlı doğrulama (TOTP). Gizli anahtar Data Protection ile şifreli saklanır.</summary>
    public bool TwoFactorEnabled { get; set; }
    public string? TwoFactorSecret { get; set; }
    public string? PendingTwoFactorSecret { get; set; }
    /// <summary>Aynı 30 sn'lik kodun ikinci kez kullanılmasını engeller.</summary>
    public long LastTotpStep { get; set; }
}

/// <summary>Yenileme anahtarı. Ham değer yalnız istemcide (httpOnly çerez); burada SHA-256 özeti tutulur.</summary>
public class RefreshToken : Entity
{
    public Guid UserId { get; set; }
    public User? User { get; set; }
    public required string TokenHash { get; set; }
    public Guid FamilyId { get; set; }
    public DateTime ExpiresAt { get; set; }
    public DateTime? RevokedAt { get; set; }
    public Guid? ReplacedById { get; set; }
    public string? CreatedIp { get; set; }
    public string? UserAgent { get; set; }
}

public class AuditLog
{
    public long Id { get; set; }
    public DateTime CreatedAt { get; set; }
    public Guid? UserId { get; set; }
    public string? UserName { get; set; }
    public required string Action { get; set; }
    public string? Entity { get; set; }
    public string? EntityId { get; set; }
    public string? Details { get; set; }
    public string? Ip { get; set; }
}

// ---------------- Site ayarları ve medya ----------------

/// <summary>Anahtar-değer site ayarı (iletişim, SEO, sosyal medya, analitik...).</summary>
public class SiteSetting
{
    public required string Key { get; set; }
    public string? Value { get; set; }
    public DateTime UpdatedAt { get; set; }
    public Guid? UpdatedBy { get; set; }
}

/// <summary>Panelden yüklenen görsel. Veritabanında saklanır → yedekle birlikte taşınır, sunucu klasör izni gerekmez.</summary>
public class MediaFile : Entity
{
    public required string FileName { get; set; }
    public required string ContentType { get; set; }
    public long Size { get; set; }
    public int Width { get; set; }
    public int Height { get; set; }
    public string? Alt { get; set; }
    public required string Sha256 { get; set; }
    public byte[] Data { get; set; } = [];
    public Guid? UploadedBy { get; set; }
}

// ---------------- İçerik ----------------

public class HeroSlide : ContentEntity
{
    public string? Eyebrow { get; set; }
    public string Title { get; set; } = "";
    public string? Subtitle { get; set; }
    public Guid? ImageId { get; set; }
    public string? CtaText { get; set; }
    public string? CtaUrl { get; set; }
    public string? Cta2Text { get; set; }
    public string? Cta2Url { get; set; }
}

public class Service : ContentEntity
{
    public string Slug { get; set; } = "";
    public string Title { get; set; } = "";
    public string? Summary { get; set; }
    /// <summary>Basit Markdown (## başlık, - liste, **kalın**, [bağlantı](url)).</summary>
    public string? Body { get; set; }
    public string? Icon { get; set; }
    public Guid? ImageId { get; set; }
    /// <summary>Satır satır öne çıkan maddeler.</summary>
    public string? Highlights { get; set; }
    public bool IsFeatured { get; set; } = true;
    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }
}

public class Stat : ContentEntity
{
    public string Label { get; set; } = "";
    public string Value { get; set; } = "";
    public string? Suffix { get; set; }
    public string? Icon { get; set; }
}

/// <summary>"Neden KTL?" maddeleri.</summary>
public class Feature : ContentEntity
{
    public string Title { get; set; } = "";
    public string? Description { get; set; }
    public string? Icon { get; set; }
}

public class ProcessStep : ContentEntity
{
    public string Title { get; set; } = "";
    public string? Description { get; set; }
    public string? Icon { get; set; }
}

public class Testimonial : ContentEntity
{
    public string Name { get; set; } = "";
    public string? Company { get; set; }
    public string Text { get; set; } = "";
    public int Rating { get; set; } = 5;
    public Guid? ImageId { get; set; }
}

public class ClientLogo : ContentEntity
{
    public string Name { get; set; } = "";
    public Guid? ImageId { get; set; }
    public string? Url { get; set; }
}

public class Faq : ContentEntity
{
    public string Question { get; set; } = "";
    public string Answer { get; set; } = "";
    public string? Category { get; set; }
    /// <summary>Doluysa ilgili hizmet sayfasında da gösterilir.</summary>
    public Guid? ServiceId { get; set; }
    public bool ShowOnHome { get; set; } = true;
}

public class BlogPost : ContentEntity
{
    public string Slug { get; set; } = "";
    public string Title { get; set; } = "";
    public string? Excerpt { get; set; }
    public string? Body { get; set; }
    public Guid? CoverId { get; set; }
    public string? Tags { get; set; }
    public string? Author { get; set; }
    public DateTime PublishedAt { get; set; }
    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }
}

/// <summary>Hakkımızda, KVKK, Çerez Politikası gibi sabit sayfalar.</summary>
public class Page : ContentEntity
{
    public string Slug { get; set; } = "";
    public string Title { get; set; } = "";
    public string? Subtitle { get; set; }
    public string? Body { get; set; }
    public Guid? ImageId { get; set; }
    public bool ShowInFooter { get; set; } = true;
    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }
}

public class Branch : ContentEntity
{
    public string Name { get; set; } = "";
    public string? City { get; set; }
    public string? Address { get; set; }
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public string? WorkingHours { get; set; }
    public bool IsHeadquarters { get; set; }
}

/// <summary>Eski adreslerden yeni adrese kalıcı yönlendirme (SEO değerini korur).</summary>
public class Redirect : ContentEntity
{
    public string FromPath { get; set; } = "";
    public string ToPath { get; set; } = "";
    public bool IsPermanent { get; set; } = true;
    public int Hits { get; set; }
}

// ---------------- Satış ----------------

/// <summary>Teklif / iletişim / geri arama talebi. Kaynak (UTM, açılış sayfası) satış raporları için tutulur.</summary>
public class Lead : Entity
{
    public LeadType Type { get; set; }
    public LeadStatus Status { get; set; } = LeadStatus.New;
    public required string FullName { get; set; }
    public string? Company { get; set; }
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string? ServiceName { get; set; }
    public string? Origin { get; set; }
    public string? Destination { get; set; }
    public string? CargoType { get; set; }
    public string? Weight { get; set; }
    public DateTime? ShipDate { get; set; }
    public string? Message { get; set; }
    public bool Consent { get; set; }
    public bool MarketingConsent { get; set; }
    public string? Ip { get; set; }
    public string? UserAgent { get; set; }
    public string? UtmSource { get; set; }
    public string? UtmMedium { get; set; }
    public string? UtmCampaign { get; set; }
    public string? Referrer { get; set; }
    public string? LandingPage { get; set; }
    public string? Notes { get; set; }
    public Guid? AssignedToId { get; set; }
}

public class Shipment : Entity
{
    public required string TrackingCode { get; set; }
    public required string CustomerName { get; set; }
    public string? Origin { get; set; }
    public string? Destination { get; set; }
    public ShipmentStatus Status { get; set; } = ShipmentStatus.Received;
    public DateTime? EstimatedDelivery { get; set; }
    public string? CargoDescription { get; set; }
    /// <summary>Yalnız panelde görünür.</summary>
    public string? InternalNotes { get; set; }
    public bool IsActive { get; set; } = true;
    public List<ShipmentEvent> Events { get; set; } = [];
}

public class ShipmentEvent : Entity
{
    public Guid ShipmentId { get; set; }
    public ShipmentStatus Status { get; set; }
    public string? Location { get; set; }
    public string? Description { get; set; }
    public DateTime OccurredAt { get; set; }
}
