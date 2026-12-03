using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using KtlLojistik.Application;
using KtlLojistik.Domain;

namespace KtlLojistik.Infrastructure.Security;

/// <summary>ASP.NET Identity v3 şifre özeti (PBKDF2-HMAC-SHA512, 100.000 tur, tuzlu).</summary>
public class PasswordHasher : IPasswordHasher
{
    private static readonly PasswordHasher<object> Inner = new();
    private static readonly object Subject = new();

    public string Hash(string password) => Inner.HashPassword(Subject, password);

    public bool Verify(string hash, string password)
    {
        try { return Inner.VerifyHashedPassword(Subject, hash, password) != PasswordVerificationResult.Failed; }
        catch (FormatException) { return false; }
    }
}

public class JwtOptions
{
    public const string Issuer = "ktl-lojistik";
    public const string Audience = "ktl-lojistik-panel";
    public string Key { get; set; } = "";
    public int AccessMinutes { get; set; } = 15;
    public int RefreshDays { get; set; } = 7;

    public SymmetricSecurityKey SigningKey()
    {
        if (Encoding.UTF8.GetByteCount(Key) < 48)
            throw new InvalidOperationException("Jwt:Key en az 48 karakter olmalı (ortam değişkeni Jwt__Key veya web.config).");
        return new SymmetricSecurityKey(Encoding.UTF8.GetBytes(Key));
    }
}

public static class Claims
{
    public const string Role = "role";
    public const string Name = "name";
    public const string Stamp = "stamp";
}

public class TokenService(JwtOptions options, TimeProvider time) : ITokenService
{
    public TimeSpan RefreshLifetime => TimeSpan.FromDays(options.RefreshDays);

    public (string Token, DateTime ExpiresAt) CreateAccessToken(User user)
    {
        var now = time.GetUtcNow().UtcDateTime;
        var exp = now.AddMinutes(options.AccessMinutes);
        var token = new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Issuer = JwtOptions.Issuer,
            Audience = JwtOptions.Audience,
            Claims = new Dictionary<string, object>
            {
                [JwtRegisteredClaimNames.Sub] = user.Id.ToString(),
                [JwtRegisteredClaimNames.Jti] = Guid.NewGuid().ToString("N"),
                [Claims.Role] = user.Role.ToString(),
                [Claims.Name] = user.UserName,
                [Claims.Stamp] = user.SecurityStamp,
            },
            IssuedAt = now,
            NotBefore = now,
            Expires = exp,
            SigningCredentials = new SigningCredentials(options.SigningKey(), SecurityAlgorithms.HmacSha256),
        });
        return (token, exp);
    }

    public string NewRefreshToken() => Base64Url(RandomNumberGenerator.GetBytes(48));

    public string HashToken(string raw) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(raw)));

    private static string Base64Url(byte[] b) => Convert.ToBase64String(b).TrimEnd('=').Replace('+', '-').Replace('/', '_');
}

/// <summary>ASP.NET Data Protection (AES-256-CBC + HMACSHA256); anahtarlar veritabanında, düzenli döndürülür.</summary>
public class SecretProtector(IDataProtectionProvider provider) : ISecretProtector
{
    private IDataProtector P(string purpose) => provider.CreateProtector("KtlLojistik." + purpose);

    public string Protect(string purpose, string value) => P(purpose).Protect(value);

    public string? Unprotect(string purpose, string? value)
    {
        if (string.IsNullOrEmpty(value)) return null;
        try { return P(purpose).Unprotect(value); }
        catch (CryptographicException) { return null; }
    }

    public string ProtectTimed(string purpose, string value, TimeSpan lifetime) => P(purpose).ToTimeLimitedDataProtector().Protect(value, lifetime);

    public string? UnprotectTimed(string purpose, string? value)
    {
        if (string.IsNullOrEmpty(value) || value.Length > 2000) return null;
        try { return P(purpose).ToTimeLimitedDataProtector().Unprotect(value); }
        catch (CryptographicException) { return null; }
    }
}

/// <summary>RFC 6238 TOTP (Google Authenticator, Microsoft Authenticator uyumlu): 6 hane, 30 sn, HMAC-SHA1.</summary>
public class TotpService(TimeProvider time) : ITotpService
{
    private const string B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

    public string NewSecret()
    {
        var bytes = RandomNumberGenerator.GetBytes(20);
        var sb = new StringBuilder();
        int buffer = 0, bits = 0;
        foreach (var b in bytes)
        {
            buffer = (buffer << 8) | b;
            bits += 8;
            while (bits >= 5)
            {
                sb.Append(B32[(buffer >> (bits - 5)) & 31]);
                bits -= 5;
            }
        }
        if (bits > 0) sb.Append(B32[(buffer << (5 - bits)) & 31]);
        return sb.ToString();
    }

    public long? Verify(string base32Secret, string? code, long lastUsedStep)
    {
        var c = new string((code ?? "").Where(char.IsDigit).ToArray());
        if (c.Length != 6) return null;
        var key = Decode(base32Secret);
        var step = time.GetUtcNow().ToUnixTimeSeconds() / 30;
        for (var offset = -1; offset <= 1; offset++)
        {
            var s = step + offset;
            if (s <= lastUsedStep) continue;
            if (CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(Compute(key, s)), Encoding.ASCII.GetBytes(c))) return s;
        }
        return null;
    }

    public string OtpAuthUri(string base32Secret, string account, string issuer) =>
        $"otpauth://totp/{Uri.EscapeDataString(issuer)}:{Uri.EscapeDataString(account)}?secret={base32Secret}&issuer={Uri.EscapeDataString(issuer)}&digits=6&period=30";

    public static string Compute(byte[] key, long step)
    {
        Span<byte> counter = stackalloc byte[8];
        System.Buffers.Binary.BinaryPrimitives.WriteInt64BigEndian(counter, step);
        var hash = HMACSHA1.HashData(key, counter);
        var o = hash[^1] & 0x0F;
        var bin = ((hash[o] & 0x7F) << 24) | (hash[o + 1] << 16) | (hash[o + 2] << 8) | hash[o + 3];
        return (bin % 1_000_000).ToString("D6");
    }

    public static byte[] Decode(string s)
    {
        s = s.TrimEnd('=').ToUpperInvariant();
        var output = new List<byte>();
        int buffer = 0, bits = 0;
        foreach (var ch in s)
        {
            var v = B32.IndexOf(ch);
            if (v < 0) continue;
            buffer = (buffer << 5) | v;
            bits += 5;
            if (bits >= 8)
            {
                output.Add((byte)((buffer >> (bits - 8)) & 0xFF));
                bits -= 8;
            }
        }
        return [.. output];
    }
}
