using System.Net;
using System.Threading.Channels;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using MimeKit;
using KtlLojistik.Application;
using KtlLojistik.Domain;

namespace KtlLojistik.Infrastructure.Messaging;

public class SmtpOptions
{
    public string? Host { get; set; }
    public int Port { get; set; } = 587;
    public string? User { get; set; }
    public string? Password { get; set; }
    public string? FromEmail { get; set; }
    public string FromName { get; set; } = "KTL Lojistik Web";
    /// <summary>StartTls | SslOnConnect | None</summary>
    public string Security { get; set; } = "StartTls";
    public bool IsConfigured => !string.IsNullOrWhiteSpace(Host) && !string.IsNullOrWhiteSpace(FromEmail);
}

/// <summary>
/// Yeni talep gelince satış ekibine e-posta. SMTP bilgileri sunucudaki web.config'de (Smtp__Host ...),
/// alıcılar panelde "notify.leadEmails" ayarında. Yapılandırma yoksa yalnız günlüğe yazar.
/// </summary>
public class LeadNotificationQueue : ILeadNotifier
{
    private readonly Channel<Guid> _channel = Channel.CreateBounded<Guid>(new BoundedChannelOptions(500) { FullMode = BoundedChannelFullMode.DropOldest });
    public ChannelReader<Guid> Reader => _channel.Reader;
    /// <summary>Form yanıtı beklemesin: talep kuyruğa girer, e-postayı arka plan işçisi gönderir.</summary>
    public Task NotifyAsync(Lead lead, CancellationToken ct) => _channel.Writer.WriteAsync(lead.Id, ct).AsTask();
}

public class LeadNotificationWorker(LeadNotificationQueue queue, IServiceScopeFactory scopes, SmtpOptions smtp, ILogger<LeadNotificationWorker> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var id in queue.Reader.ReadAllAsync(stoppingToken))
        {
            try
            {
                using var scope = scopes.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<IAppDbContext>();
                var lead = await db.Leads.AsNoTracking().FirstOrDefaultAsync(l => l.Id == id, stoppingToken);
                if (lead is not null) await SendAsync(lead, db, stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                log.LogWarning(ex, "Talep bildirimi gönderilemedi: {Id}", id);
            }
        }
    }

    private async Task SendAsync(Lead lead, IAppDbContext db, CancellationToken ct)
    {
        var to = (await db.SiteSettings.AsNoTracking().Where(s => s.Key == "notify.leadEmails").Select(s => s.Value).FirstOrDefaultAsync(ct))
            ?.Split([',', ';', ' '], StringSplitOptions.RemoveEmptyEntries).Where(e => e.Contains('@')).Take(10).ToList() ?? [];
        if (!smtp.IsConfigured || to.Count == 0)
        {
            log.LogInformation("Yeni talep ({Type}) alındı: {Name}. E-posta bildirimi yapılandırılmamış.", lead.Type, lead.FullName);
            return;
        }

        var msg = new MimeMessage();
        msg.From.Add(new MailboxAddress(smtp.FromName, smtp.FromEmail!));
        foreach (var t in to) msg.To.Add(MailboxAddress.Parse(t));
        if (lead.Email is { } reply) msg.ReplyTo.Add(new MailboxAddress(lead.FullName, reply));
        var type = lead.Type switch { LeadType.Quote => "Teklif talebi", LeadType.Callback => "Geri arama talebi", _ => "İletişim mesajı" };
        msg.Subject = $"[KTL Web] {type}: {lead.FullName}{(lead.ServiceName is { } s ? " — " + s : "")}";

        string Row(string k, string? v) => string.IsNullOrWhiteSpace(v) ? "" :
            $"<tr><td style=\"padding:6px 12px;color:#777;white-space:nowrap\">{k}</td><td style=\"padding:6px 12px\">{WebUtility.HtmlEncode(v)}</td></tr>";
        var html = $"""
            <div style="font-family:Arial,sans-serif;max-width:640px">
              <h2 style="color:#B8963E;margin:0 0 12px">{type}</h2>
              <table style="border-collapse:collapse;font-size:14px">
                {Row("Ad Soyad", lead.FullName)}{Row("Firma", lead.Company)}{Row("Telefon", lead.Phone)}{Row("E-posta", lead.Email)}
                {Row("Hizmet", lead.ServiceName)}{Row("Çıkış", lead.Origin)}{Row("Varış", lead.Destination)}{Row("Yük", lead.CargoType)}
                {Row("Ağırlık/Hacim", lead.Weight)}{Row("Yükleme tarihi", lead.ShipDate?.ToString("dd.MM.yyyy"))}{Row("Mesaj", lead.Message)}
                {Row("Kaynak", lead.UtmSource ?? lead.Referrer)}{Row("Kampanya", lead.UtmCampaign)}{Row("Açılış sayfası", lead.LandingPage)}
              </table>
              <p style="color:#999;font-size:12px">Yönetim panelinde Talepler bölümünden takip edebilirsiniz.</p>
            </div>
            """;
        msg.Body = new BodyBuilder { HtmlBody = html }.ToMessageBody();

        using var client = new SmtpClient { Timeout = 15000 };
        var sec = smtp.Security switch { "SslOnConnect" => SecureSocketOptions.SslOnConnect, "None" => SecureSocketOptions.None, _ => SecureSocketOptions.StartTls };
        await client.ConnectAsync(smtp.Host!, smtp.Port, sec, ct);
        if (!string.IsNullOrEmpty(smtp.User)) await client.AuthenticateAsync(smtp.User, smtp.Password ?? "", ct);
        await client.SendAsync(new MailKit.SendRequest(msg), ct);
        await client.DisconnectAsync(true, ct);
    }
}
