using Microsoft.EntityFrameworkCore;
using KtlLojistik.Domain;

namespace KtlLojistik.Application;

public static class PasswordPolicy
{
    public const int MinLength = 10;

    public static void Validate(string? password)
    {
        if (password is null || password.Length < MinLength || password.Length > 128 ||
            !password.Any(char.IsLetter) || !password.Any(char.IsDigit))
            throw new BadRequestException($"Şifre en az {MinLength} karakter olmalı, harf ve rakam içermelidir.");
    }
}

public class AuthService(IAppDbContext db, IPasswordHasher hasher, ITokenService tokens, ICurrentUser me, AccessGuard guard,
    ISecretProtector protector, ITotpService totp)
{
    public const int MaxFailedAttempts = 5;
    public static readonly TimeSpan LockoutDuration = TimeSpan.FromMinutes(15);
    private const string Generic = "Kullanıcı adı veya şifre hatalı.";
    private const string ChallengePurpose = "login-2fa";
    internal const string SecretPurpose = "totp-secret";
    private static string? _dummyHash;

    public static UserDto ToDto(User u) => new(u.Id, u.UserName, u.FullName, u.Email, u.Role, u.IsActive, u.LastLoginAt, u.LockoutEnd,
        u.MustChangePassword, u.TwoFactorEnabled, u.CreatedAt);

    public async Task<LoginOutcome> LoginAsync(LoginRequest req, CancellationToken ct)
    {
        var name = (req.UserName ?? "").Trim().ToLowerInvariant();
        var user = name.Length is > 0 and <= 64 ? await db.Users.FirstOrDefaultAsync(u => u.UserName == name, ct) : null;
        var now = guard.Now;

        if (user is null)
        {
            // Kullanıcı yokken de aynı sürede yanıt: kullanıcı adı tahmini zorlaşır.
            hasher.Verify(_dummyHash ??= hasher.Hash(Guid.NewGuid().ToString()), req.Password ?? "");
            guard.Audit("auth.login.failed", "User", null, $"Bilinmeyen kullanıcı: {Text.Clean(name, 64)}");
            await db.SaveChangesAsync(ct);
            throw new UnauthorizedException(Generic);
        }
        EnsureNotLocked(user, now);
        if (!hasher.Verify(user.PasswordHash, req.Password ?? "") || !user.IsActive)
        {
            await RegisterFailureAsync(user, now, user.IsActive ? "Hatalı şifre" : "Pasif hesap", ct);
            throw new UnauthorizedException(Generic);
        }

        if (user.TwoFactorEnabled)
        {
            // Şifre doğru; ikinci adım için 5 dakikalık, imzalı ve şifreli ara anahtar.
            var challenge = protector.ProtectTimed(ChallengePurpose, $"{user.Id:N}|{user.SecurityStamp}", TimeSpan.FromMinutes(5));
            guard.Audit("auth.login.password-ok", "User", user.Id, "2FA bekleniyor");
            await db.SaveChangesAsync(ct);
            return new LoginOutcome(null, challenge);
        }
        return new LoginOutcome(await CompleteLoginAsync(user, now, ct), null);
    }

    public async Task<AuthResult> LoginTwoFactorAsync(TwoFactorLoginRequest req, CancellationToken ct)
    {
        var payload = protector.UnprotectTimed(ChallengePurpose, req.Challenge);
        var parts = payload?.Split('|');
        if (parts is not { Length: 2 } || !Guid.TryParseExact(parts[0], "N", out var id))
            throw new UnauthorizedException("Doğrulama süresi doldu. Lütfen yeniden giriş yapın.");
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == id, ct) ?? throw new UnauthorizedException();
        var now = guard.Now;
        EnsureNotLocked(user, now);
        if (!user.IsActive || user.SecurityStamp != parts[1] || !user.TwoFactorEnabled) throw new UnauthorizedException();

        var secret = protector.Unprotect(SecretPurpose, user.TwoFactorSecret) ?? throw new UnauthorizedException();
        var step = totp.Verify(secret, req.Code, user.LastTotpStep);
        if (step is null)
        {
            await RegisterFailureAsync(user, now, "Hatalı 2FA kodu", ct);
            throw new UnauthorizedException("Doğrulama kodu hatalı.");
        }
        user.LastTotpStep = step.Value;
        return await CompleteLoginAsync(user, now, ct);
    }

    private static void EnsureNotLocked(User user, DateTime now)
    {
        if (user.LockoutEnd is { } until && until > now)
            throw new UnauthorizedException($"Çok fazla hatalı deneme. Hesap {(int)Math.Ceiling((until - now).TotalMinutes)} dakika kilitli.");
    }

    private async Task RegisterFailureAsync(User user, DateTime now, string reason, CancellationToken ct)
    {
        user.FailedLoginCount++;
        if (user.FailedLoginCount >= MaxFailedAttempts)
        {
            user.LockoutEnd = now.Add(LockoutDuration);
            user.FailedLoginCount = 0;
            guard.Audit("auth.lockout", "User", user.Id, user.UserName);
        }
        guard.Audit("auth.login.failed", "User", user.Id, reason);
        await db.SaveChangesAsync(ct);
    }

    private async Task<AuthResult> CompleteLoginAsync(User user, DateTime now, CancellationToken ct)
    {
        user.FailedLoginCount = 0;
        user.LockoutEnd = null;
        user.LastLoginAt = now;
        var (raw, refresh) = NewRefresh(user.Id, Guid.NewGuid(), now);
        db.RefreshTokens.Add(refresh);
        db.AuditLogs.Add(new AuditLog { CreatedAt = now, UserId = user.Id, UserName = user.UserName, Action = "auth.login", Entity = "User", EntityId = user.Id.ToString(), Ip = me.Ip, Details = Text.Clean(me.UserAgent, 300) });
        await db.RefreshTokens.Where(t => t.UserId == user.Id && t.ExpiresAt < now.AddDays(-7)).ExecuteDeleteAsync(ct);
        await db.SaveChangesAsync(ct);
        return Result(user, raw, refresh);
    }

    public async Task<AuthResult> RefreshAsync(string? raw, CancellationToken ct)
    {
        if (string.IsNullOrEmpty(raw) || raw.Length > 200) throw new UnauthorizedException();
        var hash = tokens.HashToken(raw);
        var token = await db.RefreshTokens.Include(t => t.User).FirstOrDefaultAsync(t => t.TokenHash == hash, ct) ?? throw new UnauthorizedException();
        var now = guard.Now;

        if (token.RevokedAt is not null)
        {
            // Kullanılmış anahtar yeniden geldi: çalınmış olabilir → tüm zincir iptal.
            await db.RefreshTokens.Where(t => t.FamilyId == token.FamilyId && t.RevokedAt == null)
                .ExecuteUpdateAsync(s => s.SetProperty(t => t.RevokedAt, now), ct);
            db.AuditLogs.Add(new AuditLog { CreatedAt = now, UserId = token.UserId, UserName = token.User?.UserName, Action = "auth.token.reuse", Entity = "User", EntityId = token.UserId.ToString(), Ip = me.Ip });
            await db.SaveChangesAsync(ct);
            throw new UnauthorizedException();
        }
        if (token.ExpiresAt <= now || token.User is not { IsActive: true } user) throw new UnauthorizedException();

        var (newRaw, next) = NewRefresh(user.Id, token.FamilyId, now);
        token.RevokedAt = now;
        token.ReplacedById = next.Id;
        db.RefreshTokens.Add(next);
        await db.SaveChangesAsync(ct);
        return Result(user, newRaw, next);
    }

    public async Task LogoutAsync(string? raw, CancellationToken ct)
    {
        if (string.IsNullOrEmpty(raw) || raw.Length > 200) return;
        var hash = tokens.HashToken(raw);
        var token = await db.RefreshTokens.FirstOrDefaultAsync(t => t.TokenHash == hash, ct);
        if (token is null) return;
        token.RevokedAt ??= guard.Now;
        db.AuditLogs.Add(new AuditLog { CreatedAt = guard.Now, UserId = token.UserId, Action = "auth.logout", Entity = "User", EntityId = token.UserId.ToString(), Ip = me.Ip });
        await db.SaveChangesAsync(ct);
    }

    public async Task<UserDto> MeAsync(CancellationToken ct) => ToDto(await CurrentAsync(ct));

    private async Task<User> CurrentAsync(CancellationToken ct) =>
        await db.Users.FirstOrDefaultAsync(u => u.Id == guard.UserId, ct) ?? throw new UnauthorizedException();

    public async Task ChangePasswordAsync(ChangePasswordRequest req, CancellationToken ct)
    {
        var user = await CurrentAsync(ct);
        if (!hasher.Verify(user.PasswordHash, req.CurrentPassword ?? "")) throw new BadRequestException("Mevcut şifre hatalı.");
        PasswordPolicy.Validate(req.NewPassword);
        if (req.NewPassword == req.CurrentPassword) throw new BadRequestException("Yeni şifre eskisiyle aynı olamaz.");
        user.PasswordHash = hasher.Hash(req.NewPassword);
        user.MustChangePassword = false;
        user.SecurityStamp = Guid.NewGuid().ToString("N");
        await RevokeAllAsync(db, user.Id, guard.Now, ct);
        guard.Audit("auth.password.changed", "User", user.Id);
        await db.SaveChangesAsync(ct);
    }

    // ---------- İki adımlı doğrulama ----------

    public async Task<TwoFactorSetupDto> BeginTwoFactorSetupAsync(CancellationToken ct)
    {
        var user = await CurrentAsync(ct);
        if (user.TwoFactorEnabled) throw new BadRequestException("İki adımlı doğrulama zaten açık.");
        var secret = totp.NewSecret();
        user.PendingTwoFactorSecret = protector.Protect(SecretPurpose, secret);
        await db.SaveChangesAsync(ct);
        return new TwoFactorSetupDto(secret, totp.OtpAuthUri(secret, user.UserName, "KTL Lojistik"));
    }

    public async Task EnableTwoFactorAsync(TwoFactorCodeRequest req, CancellationToken ct)
    {
        var user = await CurrentAsync(ct);
        var secret = protector.Unprotect(SecretPurpose, user.PendingTwoFactorSecret) ?? throw new BadRequestException("Önce kurulumu başlatın.");
        var step = totp.Verify(secret, req.Code, 0) ?? throw new BadRequestException("Kod hatalı. Uygulamadaki güncel 6 haneli kodu girin.");
        user.TwoFactorSecret = user.PendingTwoFactorSecret;
        user.PendingTwoFactorSecret = null;
        user.TwoFactorEnabled = true;
        user.LastTotpStep = step;
        user.SecurityStamp = Guid.NewGuid().ToString("N");
        await RevokeAllAsync(db, user.Id, guard.Now, ct);
        guard.Audit("auth.2fa.enabled", "User", user.Id);
        await db.SaveChangesAsync(ct);
    }

    public async Task DisableTwoFactorAsync(TwoFactorCodeRequest req, CancellationToken ct)
    {
        var user = await CurrentAsync(ct);
        if (!user.TwoFactorEnabled) return;
        if (!hasher.Verify(user.PasswordHash, req.Password ?? "")) throw new BadRequestException("Şifre hatalı.");
        var secret = protector.Unprotect(SecretPurpose, user.TwoFactorSecret);
        if (secret is null || totp.Verify(secret, req.Code, user.LastTotpStep) is null) throw new BadRequestException("Doğrulama kodu hatalı.");
        ClearTwoFactor(user);
        await RevokeAllAsync(db, user.Id, guard.Now, ct);
        guard.Audit("auth.2fa.disabled", "User", user.Id);
        await db.SaveChangesAsync(ct);
    }

    internal static void ClearTwoFactor(User user)
    {
        user.TwoFactorEnabled = false;
        user.TwoFactorSecret = null;
        user.PendingTwoFactorSecret = null;
        user.LastTotpStep = 0;
        user.SecurityStamp = Guid.NewGuid().ToString("N");
    }

    internal static Task RevokeAllAsync(IAppDbContext db, Guid userId, DateTime now, CancellationToken ct) =>
        db.RefreshTokens.Where(t => t.UserId == userId && t.RevokedAt == null).ExecuteUpdateAsync(s => s.SetProperty(t => t.RevokedAt, now), ct);

    private (string Raw, RefreshToken Token) NewRefresh(Guid userId, Guid family, DateTime now)
    {
        var raw = tokens.NewRefreshToken();
        return (raw, new RefreshToken
        {
            UserId = userId,
            FamilyId = family,
            TokenHash = tokens.HashToken(raw),
            CreatedAt = now,
            ExpiresAt = now.Add(tokens.RefreshLifetime),
            CreatedIp = me.Ip,
            UserAgent = Text.Clean(me.UserAgent, 300),
        });
    }

    private AuthResult Result(User user, string raw, RefreshToken refresh)
    {
        var (access, exp) = tokens.CreateAccessToken(user);
        return new AuthResult(access, exp, raw, refresh.ExpiresAt, ToDto(user));
    }
}

public class UserService(IAppDbContext db, IPasswordHasher hasher, AccessGuard guard)
{
    public async Task<IReadOnlyList<UserDto>> ListAsync(CancellationToken ct) =>
        (await db.Users.OrderBy(u => u.Role).ThenBy(u => u.FullName).ToListAsync(ct)).Select(AuthService.ToDto).ToList();

    public async Task<UserDto> CreateAsync(CreateUserRequest req, CancellationToken ct)
    {
        var name = NormalizeUserName(req.UserName);
        if (await db.Users.AnyAsync(u => u.UserName == name, ct)) throw new ConflictException("Bu kullanıcı adı kullanılıyor.");
        PasswordPolicy.Validate(req.Password);
        RequireRole(req.Role);
        var user = new User
        {
            UserName = name,
            FullName = Text.Required(req.FullName, 120, "Ad Soyad"),
            Email = Text.Email(req.Email),
            Role = req.Role,
            PasswordHash = hasher.Hash(req.Password),
            MustChangePassword = true,
            CreatedAt = guard.Now,
        };
        db.Users.Add(user);
        guard.Audit("user.created", "User", user.Id, $"{user.UserName} ({user.Role})");
        await db.SaveChangesAsync(ct);
        return AuthService.ToDto(user);
    }

    public async Task<UserDto> UpdateAsync(Guid id, UpdateUserRequest req, CancellationToken ct)
    {
        var user = await Find(id, ct);
        RequireRole(req.Role);
        var demoted = user.Role == UserRole.Admin && (req.Role != UserRole.Admin || !req.IsActive);
        if (demoted && id == guard.UserId) throw new BadRequestException("Kendi yönetici yetkinizi kaldıramazsınız.");
        if (demoted && await db.Users.CountAsync(u => u.Role == UserRole.Admin && u.IsActive, ct) <= 1)
            throw new BadRequestException("En az bir aktif yönetici kalmalıdır.");

        var securityChanged = user.Role != req.Role || user.IsActive != req.IsActive;
        user.FullName = Text.Required(req.FullName, 120, "Ad Soyad");
        user.Email = Text.Email(req.Email);
        user.Role = req.Role;
        user.IsActive = req.IsActive;
        user.UpdatedAt = guard.Now;
        if (securityChanged)
        {
            user.SecurityStamp = Guid.NewGuid().ToString("N");
            await AuthService.RevokeAllAsync(db, user.Id, guard.Now, ct);
        }
        guard.Audit("user.updated", "User", user.Id, $"{user.UserName}: rol={user.Role}, aktif={user.IsActive}");
        await db.SaveChangesAsync(ct);
        return AuthService.ToDto(user);
    }

    public async Task ResetPasswordAsync(Guid id, ResetPasswordRequest req, CancellationToken ct)
    {
        var user = await Find(id, ct);
        PasswordPolicy.Validate(req.NewPassword);
        user.PasswordHash = hasher.Hash(req.NewPassword);
        user.MustChangePassword = id != guard.UserId;
        user.SecurityStamp = Guid.NewGuid().ToString("N");
        user.FailedLoginCount = 0;
        user.LockoutEnd = null;
        await AuthService.RevokeAllAsync(db, user.Id, guard.Now, ct);
        guard.Audit("user.password.reset", "User", user.Id, user.UserName);
        await db.SaveChangesAsync(ct);
    }

    public async Task ResetTwoFactorAsync(Guid id, CancellationToken ct)
    {
        var user = await Find(id, ct);
        AuthService.ClearTwoFactor(user);
        await AuthService.RevokeAllAsync(db, user.Id, guard.Now, ct);
        guard.Audit("user.2fa.reset", "User", user.Id, user.UserName);
        await db.SaveChangesAsync(ct);
    }

    public async Task UnlockAsync(Guid id, CancellationToken ct)
    {
        var user = await Find(id, ct);
        user.FailedLoginCount = 0;
        user.LockoutEnd = null;
        guard.Audit("user.unlocked", "User", user.Id, user.UserName);
        await db.SaveChangesAsync(ct);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        if (id == guard.UserId) throw new BadRequestException("Kendi hesabınızı silemezsiniz.");
        var user = await Find(id, ct);
        if (user.Role == UserRole.Admin && user.IsActive && await db.Users.CountAsync(u => u.Role == UserRole.Admin && u.IsActive, ct) <= 1)
            throw new BadRequestException("En az bir aktif yönetici kalmalıdır.");
        db.Users.Remove(user);
        guard.Audit("user.deleted", "User", user.Id, user.UserName);
        await db.SaveChangesAsync(ct);
    }

    private async Task<User> Find(Guid id, CancellationToken ct) =>
        await db.Users.FirstOrDefaultAsync(u => u.Id == id, ct) ?? throw new NotFoundException("Kullanıcı bulunamadı.");

    private static void RequireRole(UserRole role)
    {
        if (!Enum.IsDefined(role)) throw new BadRequestException("Geçersiz rol.");
    }

    public static string NormalizeUserName(string? raw)
    {
        var name = (raw ?? "").Trim().ToLowerInvariant();
        if (name.Length is < 3 or > 64 || !name.All(c => char.IsAsciiLetterOrDigit(c) || c is '.' or '_' or '-' or '@'))
            throw new BadRequestException("Kullanıcı adı 3-64 karakter olmalı; harf, rakam ve . _ - @ içerebilir.");
        return name;
    }
}
