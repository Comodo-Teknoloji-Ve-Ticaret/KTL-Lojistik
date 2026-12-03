using KtlLojistik.Domain;

namespace KtlLojistik.Application;

// ---------- Kimlik ----------
public record LoginRequest(string? UserName, string? Password);
public record TwoFactorLoginRequest(string? Challenge, string? Code);
public record ChangePasswordRequest(string? CurrentPassword, string NewPassword);
public record TwoFactorCodeRequest(string? Code, string? Password);
public record TwoFactorSetupDto(string Secret, string OtpAuthUri);

public record UserDto(Guid Id, string UserName, string FullName, string? Email, UserRole Role, bool IsActive, DateTime? LastLoginAt,
    DateTime? LockoutEnd, bool MustChangePassword, bool TwoFactorEnabled, DateTime CreatedAt);

/// <summary>Giriş sonucu: ya anahtarlar ya da 2FA ara adımı.</summary>
public record AuthResult(string AccessToken, DateTime ExpiresAt, string RefreshToken, DateTime RefreshExpiresAt, UserDto User);
public record LoginOutcome(AuthResult? Auth, string? TwoFactorChallenge);

public record CreateUserRequest(string? UserName, string? FullName, string? Email, UserRole Role, string Password);
public record UpdateUserRequest(string? FullName, string? Email, UserRole Role, bool IsActive);
public record ResetPasswordRequest(string NewPassword);

// ---------- Medya ----------
public record MediaDto(Guid Id, string FileName, string ContentType, long Size, int Width, int Height, string? Alt, DateTime CreatedAt, string Url);
public record UpdateMediaRequest(string? Alt);
public record MediaUpload(Stream Content, string FileName, long Length, int Width, int Height, string? Alt);

// ---------- Ayarlar ----------
public record SaveSettingsRequest(Dictionary<string, string?> Values);

// ---------- Sıralama ----------
public record ReorderRequest(List<Guid> Ids);

// ---------- Talepler ----------
public record CreateLeadRequest(
    LeadType Type, string? FullName, string? Company, string? Phone, string? Email, string? ServiceName,
    string? Origin, string? Destination, string? CargoType, string? Weight, DateTime? ShipDate, string? Message,
    bool Consent, bool MarketingConsent, string? UtmSource, string? UtmMedium, string? UtmCampaign, string? Referrer, string? LandingPage,
    /// <summary>Bot tuzağı: insanlar görmez, doluysa istek sessizce yutulur.</summary>
    string? Website,
    /// <summary>Form açıldıktan sonra geçen süre (ms). 2 sn'den kısa ise bot sayılır.</summary>
    int? ElapsedMs);

public record UpdateLeadRequest(LeadStatus Status, string? Notes, Guid? AssignedToId);
public record LeadQuery(LeadStatus? Status, LeadType? Type, string? Q, int? Page, int? PageSize);

// ---------- Sevkiyat ----------
public record SaveShipmentRequest(string? TrackingCode, string? CustomerName, string? Origin, string? Destination, ShipmentStatus Status,
    DateTime? EstimatedDelivery, string? CargoDescription, string? InternalNotes, bool IsActive);
public record AddShipmentEventRequest(ShipmentStatus Status, string? Location, string? Description, DateTime? OccurredAt);
public record ShipmentEventDto(Guid Id, ShipmentStatus Status, string? Location, string? Description, DateTime OccurredAt);
public record ShipmentDto(Guid Id, string TrackingCode, string CustomerName, string? Origin, string? Destination, ShipmentStatus Status,
    DateTime? EstimatedDelivery, string? CargoDescription, string? InternalNotes, bool IsActive, DateTime CreatedAt, DateTime? UpdatedAt,
    IReadOnlyList<ShipmentEventDto> Events);
public record PublicShipmentDto(string TrackingCode, string CustomerName, string? Origin, string? Destination, ShipmentStatus Status,
    DateTime? EstimatedDelivery, IReadOnlyList<ShipmentEventDto> Events);

// ---------- Panel özeti ----------
public record CountItem(string Key, int Count);
public record DashboardDto(int NewLeads, int LeadsLast30, int LeadsWonLast30, int ActiveShipments, int Services, int Posts, int Media,
    IReadOnlyList<CountItem> LeadsByStatus, IReadOnlyList<CountItem> LeadsBySource, IReadOnlyList<CountItem> LeadsByService,
    IReadOnlyList<CountItem> LeadsPerDay, IReadOnlyList<Lead> RecentLeads);
