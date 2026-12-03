using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using KtlLojistik.Domain;

namespace KtlLojistik.Application;

public class LeadService(IAppDbContext db, AccessGuard guard, ICurrentUser me, ILeadNotifier notifier)
{
    /// <summary>Herkese açık form. Bot tuzağı ve süre kontrolünü geçemeyen istek "başarılı" görünür ama kaydedilmez.</summary>
    public async Task<bool> CreatePublicAsync(CreateLeadRequest req, CancellationToken ct)
    {
        if (!string.IsNullOrEmpty(req.Website) || req.ElapsedMs is < 2000) return false;
        if (!Enum.IsDefined(req.Type)) throw new BadRequestException("Talep türü geçersiz.");
        if (!req.Consent) throw new BadRequestException("Devam etmek için KVKK aydınlatma metnini onaylayın.",
            new Dictionary<string, string[]> { ["consent"] = ["KVKK onayı gerekli."] });

        var phone = Text.Phone(req.Phone);
        var email = Text.Email(req.Email);
        if (phone is null && email is null) throw new BadRequestException("Size ulaşabilmemiz için telefon veya e-posta girin.",
            new Dictionary<string, string[]> { ["phone"] = ["Telefon veya e-posta gerekli."] });

        var now = guard.Now;
        // Aynı IP'den 10 dakikada 5'ten fazla talep: büyük olasılıkla kötüye kullanım.
        var since = now.AddMinutes(-10);
        if (me.Ip is { } ip && await db.Leads.CountAsync(l => l.Ip == ip && l.CreatedAt > since, ct) >= 5)
            throw new BadRequestException("Çok sayıda talep gönderildi. Lütfen bizi telefonla arayın.");

        var lead = new Lead
        {
            Type = req.Type,
            FullName = Text.Required(req.FullName, 120, "Ad Soyad"),
            Company = Text.Clean(req.Company, 160),
            Phone = phone,
            Email = email,
            ServiceName = Text.Clean(req.ServiceName, 120),
            Origin = Text.Clean(req.Origin, 160),
            Destination = Text.Clean(req.Destination, 160),
            CargoType = Text.Clean(req.CargoType, 120),
            Weight = Text.Clean(req.Weight, 60),
            ShipDate = req.ShipDate is { } d && d > now.AddDays(-1) && d < now.AddYears(2) ? DateTime.SpecifyKind(d.Date, DateTimeKind.Utc) : null,
            Message = Text.Clean(req.Message, 3000),
            Consent = true,
            MarketingConsent = req.MarketingConsent,
            Ip = me.Ip,
            UserAgent = Text.Clean(me.UserAgent, 300),
            UtmSource = Text.Clean(req.UtmSource, 100),
            UtmMedium = Text.Clean(req.UtmMedium, 100),
            UtmCampaign = Text.Clean(req.UtmCampaign, 100),
            Referrer = Text.Clean(req.Referrer, 300),
            LandingPage = Text.Clean(req.LandingPage, 300),
            CreatedAt = now,
        };
        db.Leads.Add(lead);
        await db.SaveChangesAsync(ct);
        try { await notifier.NotifyAsync(lead, ct); } catch { /* bildirim hatası talebi kaybettirmez */ }
        return true;
    }

    public async Task<Paged<Lead>> ListAsync(LeadQuery q, CancellationToken ct)
    {
        var (p, size) = Paging.Clamp(q.Page, q.PageSize);
        var query = Filter(q);
        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(l => l.CreatedAt).Skip((p - 1) * size).Take(size).ToListAsync(ct);
        return new Paged<Lead>(items, total, p, size);
    }

    private IQueryable<Lead> Filter(LeadQuery q)
    {
        var query = db.Leads.AsNoTracking();
        if (q.Status is { } s) query = query.Where(l => l.Status == s);
        else query = query.Where(l => l.Status != LeadStatus.Spam);
        if (q.Type is { } t) query = query.Where(l => l.Type == t);
        if (Text.Clean(q.Q, 100) is { } term)
            query = query.Where(l => l.FullName.Contains(term) || (l.Company != null && l.Company.Contains(term)) || (l.Phone != null && l.Phone.Contains(term))
                                     || (l.Email != null && l.Email.Contains(term)) || (l.Message != null && l.Message.Contains(term)));
        return query;
    }

    public async Task<Lead> UpdateAsync(Guid id, UpdateLeadRequest req, CancellationToken ct)
    {
        var lead = await db.Leads.FirstOrDefaultAsync(l => l.Id == id, ct) ?? throw new NotFoundException("Talep bulunamadı.");
        if (!Enum.IsDefined(req.Status)) throw new BadRequestException("Durum geçersiz.");
        if (req.AssignedToId is { } uid && !await db.Users.AnyAsync(u => u.Id == uid, ct)) throw new BadRequestException("Atanan kullanıcı bulunamadı.");
        var old = lead.Status;
        lead.Status = req.Status;
        lead.Notes = Text.Clean(req.Notes, 4000);
        lead.AssignedToId = req.AssignedToId;
        lead.UpdatedAt = guard.Now;
        guard.Audit("lead.updated", "Lead", id, old != lead.Status ? $"{lead.FullName}: {old} → {lead.Status}" : lead.FullName);
        await db.SaveChangesAsync(ct);
        return lead;
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        var lead = await db.Leads.FirstOrDefaultAsync(l => l.Id == id, ct) ?? throw new NotFoundException("Talep bulunamadı.");
        db.Leads.Remove(lead);
        guard.Audit("lead.deleted", "Lead", id, lead.FullName);
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Excel'in Türkçe karakterleri doğru açması için UTF-8 BOM'lu, noktalı virgüllü CSV.</summary>
    public async Task<byte[]> ExportCsvAsync(LeadQuery q, CancellationToken ct)
    {
        var rows = await Filter(q).OrderByDescending(l => l.CreatedAt).Take(20000).ToListAsync(ct);
        var sb = new StringBuilder();
        sb.AppendLine("Tarih;Tür;Durum;Ad Soyad;Firma;Telefon;E-posta;Hizmet;Çıkış;Varış;Yük;Ağırlık;Yükleme Tarihi;Mesaj;Kaynak;Kampanya;Açılış Sayfası;Notlar");
        foreach (var l in rows)
            sb.AppendLine(string.Join(';', new[]
            {
                l.CreatedAt.ToString("yyyy-MM-dd HH:mm"), l.Type.ToString(), l.Status.ToString(), l.FullName, l.Company, l.Phone, l.Email, l.ServiceName,
                l.Origin, l.Destination, l.CargoType, l.Weight, l.ShipDate?.ToString("yyyy-MM-dd"), l.Message, l.UtmSource ?? l.Referrer, l.UtmCampaign, l.LandingPage, l.Notes,
            }.Select(Csv)));
        guard.Audit("lead.exported", "Lead", null, $"{rows.Count} kayıt");
        await db.SaveChangesAsync(ct);
        return [.. Encoding.UTF8.GetPreamble(), .. Encoding.UTF8.GetBytes(sb.ToString())];
    }

    private static string Csv(string? v)
    {
        if (string.IsNullOrEmpty(v)) return "";
        // Formül enjeksiyonunu engelle (=, +, -, @ ile başlayan hücreler Excel'de çalışır).
        if (v[0] is '=' or '+' or '-' or '@' or '\t' or '\r') v = "'" + v;
        return "\"" + v.Replace("\"", "\"\"").Replace("\r", " ").Replace("\n", " ") + "\"";
    }
}

public class ShipmentService(IAppDbContext db, AccessGuard guard)
{
    private const string Alphabet = "ABCDEFGHJKLMNPRSTUVYZ23456789";

    public static ShipmentDto ToDto(Shipment s) => new(s.Id, s.TrackingCode, s.CustomerName, s.Origin, s.Destination, s.Status, s.EstimatedDelivery,
        s.CargoDescription, s.InternalNotes, s.IsActive, s.CreatedAt, s.UpdatedAt,
        s.Events.OrderByDescending(e => e.OccurredAt).Select(e => new ShipmentEventDto(e.Id, e.Status, e.Location, e.Description, e.OccurredAt)).ToList());

    public static string NewCode() => "KTL" + new string(RandomNumberGenerator.GetItems<char>(Alphabet, 8));

    public static string NormalizeCode(string? code) =>
        new string((code ?? "").Trim().ToUpperInvariant().Where(char.IsAsciiLetterOrDigit).ToArray());

    public async Task<Paged<ShipmentDto>> ListAsync(string? q, int? page, int? pageSize, CancellationToken ct)
    {
        var (p, size) = Paging.Clamp(page, pageSize);
        var query = db.Shipments.AsNoTracking().Include(s => s.Events).AsQueryable();
        if (Text.Clean(q, 100) is { } term)
            query = query.Where(s => s.TrackingCode.Contains(term.ToUpper()) || s.CustomerName.Contains(term) || (s.Origin != null && s.Origin.Contains(term)) || (s.Destination != null && s.Destination.Contains(term)));
        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(s => s.CreatedAt).Skip((p - 1) * size).Take(size).ToListAsync(ct);
        return new Paged<ShipmentDto>(items.Select(ToDto).ToList(), total, p, size);
    }

    public async Task<ShipmentDto> SaveAsync(Guid? id, SaveShipmentRequest req, CancellationToken ct)
    {
        if (!Enum.IsDefined(req.Status)) throw new BadRequestException("Durum geçersiz.");
        Shipment s;
        var now = guard.Now;
        if (id is { } existing)
        {
            s = await db.Shipments.Include(x => x.Events).FirstOrDefaultAsync(x => x.Id == existing, ct) ?? throw new NotFoundException("Sevkiyat bulunamadı.");
            s.UpdatedAt = now;
        }
        else
        {
            s = new Shipment { TrackingCode = "", CustomerName = "", CreatedAt = now };
            db.Shipments.Add(s);
        }
        var code = NormalizeCode(req.TrackingCode);
        if (code.Length == 0) code = string.IsNullOrEmpty(s.TrackingCode) ? NewCode() : s.TrackingCode;
        if (code.Length is < 6 or > 20) throw new BadRequestException("Takip kodu 6-20 harf/rakam olmalı.");
        if (await db.Shipments.AnyAsync(x => x.TrackingCode == code && x.Id != s.Id, ct)) throw new ConflictException("Bu takip kodu kullanılıyor.");

        var statusChanged = s.Status != req.Status || id is null;
        s.TrackingCode = code;
        s.CustomerName = Text.Required(req.CustomerName, 160, "Müşteri");
        s.Origin = Text.Clean(req.Origin, 160);
        s.Destination = Text.Clean(req.Destination, 160);
        s.Status = req.Status;
        s.EstimatedDelivery = req.EstimatedDelivery is { } e ? DateTime.SpecifyKind(e, DateTimeKind.Utc) : null;
        s.CargoDescription = Text.Clean(req.CargoDescription, 300);
        s.InternalNotes = Text.Clean(req.InternalNotes, 2000);
        s.IsActive = req.IsActive;
        if (statusChanged)
            db.ShipmentEvents.Add(new ShipmentEvent { ShipmentId = s.Id, Status = s.Status, Location = s.Status == ShipmentStatus.Received ? s.Origin : null, OccurredAt = now, CreatedAt = now });
        guard.Audit(id is null ? "shipment.created" : "shipment.updated", "Shipment", s.Id, $"{s.TrackingCode} {s.Status}");
        await db.SaveChangesAsync(ct);
        return await GetAsync(s.Id, ct);
    }

    public async Task<ShipmentDto> GetAsync(Guid id, CancellationToken ct) =>
        ToDto(await db.Shipments.AsNoTracking().Include(x => x.Events).FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Sevkiyat bulunamadı."));

    public async Task<ShipmentDto> AddEventAsync(Guid id, AddShipmentEventRequest req, CancellationToken ct)
    {
        if (!Enum.IsDefined(req.Status)) throw new BadRequestException("Durum geçersiz.");
        var s = await db.Shipments.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Sevkiyat bulunamadı.");
        var now = guard.Now;
        var at = req.OccurredAt is { } o ? DateTime.SpecifyKind(o, DateTimeKind.Utc) : now;
        db.ShipmentEvents.Add(new ShipmentEvent { ShipmentId = id, Status = req.Status, Location = Text.Clean(req.Location, 160), Description = Text.Clean(req.Description, 500), OccurredAt = at, CreatedAt = now });
        // En yeni hareket sevkiyatın durumunu belirler.
        var latest = await db.ShipmentEvents.Where(e => e.ShipmentId == id).MaxAsync(e => (DateTime?)e.OccurredAt, ct);
        if (latest is null || at >= latest) s.Status = req.Status;
        s.UpdatedAt = now;
        guard.Audit("shipment.event", "Shipment", id, $"{s.TrackingCode} {req.Status} {req.Location}");
        await db.SaveChangesAsync(ct);
        return await GetAsync(id, ct);
    }

    public async Task<ShipmentDto> DeleteEventAsync(Guid id, Guid eventId, CancellationToken ct)
    {
        var ev = await db.ShipmentEvents.FirstOrDefaultAsync(e => e.Id == eventId && e.ShipmentId == id, ct) ?? throw new NotFoundException("Hareket bulunamadı.");
        db.ShipmentEvents.Remove(ev);
        guard.Audit("shipment.event.deleted", "Shipment", id);
        await db.SaveChangesAsync(ct);
        return await GetAsync(id, ct);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        var s = await db.Shipments.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("Sevkiyat bulunamadı.");
        db.Shipments.Remove(s);
        guard.Audit("shipment.deleted", "Shipment", id, s.TrackingCode);
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Herkese açık takip. Müşteri adı maskelenir, iç notlar verilmez.</summary>
    public async Task<PublicShipmentDto> TrackAsync(string? code, CancellationToken ct)
    {
        var c = NormalizeCode(code);
        if (c.Length is < 6 or > 20) throw new NotFoundException("Bu takip koduna ait sevkiyat bulunamadı.");
        var s = await db.Shipments.AsNoTracking().Include(x => x.Events).FirstOrDefaultAsync(x => x.TrackingCode == c && x.IsActive, ct)
                ?? throw new NotFoundException("Bu takip koduna ait sevkiyat bulunamadı.");
        return new PublicShipmentDto(s.TrackingCode, Mask(s.CustomerName), s.Origin, s.Destination, s.Status, s.EstimatedDelivery,
            s.Events.OrderByDescending(e => e.OccurredAt).Select(e => new ShipmentEventDto(e.Id, e.Status, e.Location, e.Description, e.OccurredAt)).ToList());
    }

    public static string Mask(string name) => string.Join(' ', name.Split(' ', StringSplitOptions.RemoveEmptyEntries)
        .Select(w => w.Length <= 2 ? w[..1] + "*" : w[..2] + new string('*', Math.Min(w.Length - 2, 5))));
}

public class DashboardService(IAppDbContext db, AccessGuard guard)
{
    public async Task<DashboardDto> GetAsync(CancellationToken ct)
    {
        var now = guard.Now;
        var since = now.Date.AddDays(-29);
        var recent = await db.Leads.AsNoTracking().Where(l => l.CreatedAt >= since && l.Status != LeadStatus.Spam)
            .Select(l => new { l.CreatedAt, l.Status, l.UtmSource, l.Referrer, l.ServiceName }).ToListAsync(ct);

        var byStatus = await db.Leads.GroupBy(l => l.Status).Select(g => new { g.Key, C = g.Count() }).ToListAsync(ct);
        var perDay = Enumerable.Range(0, 30).Select(i => since.AddDays(i))
            .Select(d => new CountItem(d.ToString("yyyy-MM-dd"), recent.Count(l => l.CreatedAt.Date == d))).ToList();

        return new DashboardDto(
            NewLeads: await db.Leads.CountAsync(l => l.Status == LeadStatus.New, ct),
            LeadsLast30: recent.Count,
            LeadsWonLast30: recent.Count(l => l.Status == LeadStatus.Won),
            ActiveShipments: await db.Shipments.CountAsync(s => s.IsActive && s.Status != ShipmentStatus.Delivered && s.Status != ShipmentStatus.Cancelled, ct),
            Services: await db.Services.CountAsync(s => s.IsActive, ct),
            Posts: await db.BlogPosts.CountAsync(p => p.IsActive, ct),
            Media: await db.Media.CountAsync(ct),
            LeadsByStatus: byStatus.Select(x => new CountItem(x.Key.ToString(), x.C)).ToList(),
            LeadsBySource: recent.GroupBy(l => Source(l.UtmSource, l.Referrer)).Select(g => new CountItem(g.Key, g.Count())).OrderByDescending(x => x.Count).ToList(),
            LeadsByService: recent.GroupBy(l => l.ServiceName ?? "Belirtilmedi").Select(g => new CountItem(g.Key, g.Count())).OrderByDescending(x => x.Count).Take(8).ToList(),
            LeadsPerDay: perDay,
            RecentLeads: await db.Leads.AsNoTracking().Where(l => l.Status != LeadStatus.Spam).OrderByDescending(l => l.CreatedAt).Take(8).ToListAsync(ct));
    }

    private static string Source(string? utm, string? referrer)
    {
        if (!string.IsNullOrEmpty(utm)) return utm.ToLowerInvariant();
        if (string.IsNullOrEmpty(referrer) || !Uri.TryCreate(referrer, UriKind.Absolute, out var u)) return "doğrudan";
        var host = u.Host.ToLowerInvariant();
        if (host.Contains("google")) return "google";
        if (host.Contains("bing")) return "bing";
        if (host.Contains("yandex")) return "yandex";
        if (host.Contains("instagram")) return "instagram";
        if (host.Contains("facebook")) return "facebook";
        if (host.Contains("linkedin")) return "linkedin";
        if (host.Contains("chatgpt") || host.Contains("openai") || host.Contains("perplexity") || host.Contains("gemini") || host.Contains("claude")) return "yapay zekâ";
        return host;
    }
}
