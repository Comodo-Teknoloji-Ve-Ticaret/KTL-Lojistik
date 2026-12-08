using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using KtlLojistik.Application;
using KtlLojistik.Domain;

namespace KtlLojistik.Infrastructure.Persistence;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options), IAppDbContext, IDataProtectionKeyContext
{
    /// <summary>Paylaşılan SQL Server veritabanında diğer uygulamaların tablolarıyla karışmaması için tüm tabloların öneki.</summary>
    public const string Prefix = "ktl_";
    public const string MigrationsTable = Prefix + "__EFMigrationsHistory";

    public DbSet<User> Users => Set<User>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<SiteSetting> SiteSettings => Set<SiteSetting>();
    public DbSet<MediaFile> Media => Set<MediaFile>();
    public DbSet<HeroSlide> HeroSlides => Set<HeroSlide>();
    public DbSet<Service> Services => Set<Service>();
    public DbSet<Stat> Stats => Set<Stat>();
    public DbSet<Feature> Features => Set<Feature>();
    public DbSet<ProcessStep> ProcessSteps => Set<ProcessStep>();
    public DbSet<Testimonial> Testimonials => Set<Testimonial>();
    public DbSet<ClientLogo> ClientLogos => Set<ClientLogo>();
    public DbSet<Faq> Faqs => Set<Faq>();
    public DbSet<BlogPost> BlogPosts => Set<BlogPost>();
    public DbSet<Page> Pages => Set<Page>();
    public DbSet<Branch> Branches => Set<Branch>();
    public DbSet<Redirect> Redirects => Set<Redirect>();
    public DbSet<Lead> Leads => Set<Lead>();
    public DbSet<Shipment> Shipments => Set<Shipment>();
    public DbSet<ShipmentEvent> ShipmentEvents => Set<ShipmentEvent>();
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void ConfigureConventions(ModelConfigurationBuilder b)
    {
        // Tüm tarihler UTC saklanır; okunurken de UTC işaretlenir (JSON'da "Z" ile gider).
        b.Properties<DateTime>().HaveConversion<UtcConverter>();
        b.Properties<DateTime?>().HaveConversion<NullableUtcConverter>();
        b.Properties<string>().HaveMaxLength(500);
    }

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<DataProtectionKey>(e =>
        {
            e.ToTable(Prefix + "data_protection_keys");
            // Anahtar XML'i ~1 KB'tır: genel 500 karakter sınırı burada geçerli olmamalı (SQL Server kesme hatası verir).
            // 4000'den büyük uzunluk SQL Server'da nvarchar(max) olur; SQLite'ta da geçerlidir.
            e.Property(x => x.Xml).HasMaxLength(100_000);
            e.Property(x => x.FriendlyName).HasMaxLength(100_000);
        });

        b.Entity<User>(e =>
        {
            e.ToTable(Prefix + "users");
            e.Property(x => x.UserName).HasMaxLength(64);
            e.HasIndex(x => x.UserName).IsUnique();
            e.Property(x => x.FullName).HasMaxLength(120);
            e.Property(x => x.Email).HasMaxLength(254);
            e.Property(x => x.PasswordHash).HasMaxLength(200);
            e.Property(x => x.SecurityStamp).HasMaxLength(64);
            e.Property(x => x.TwoFactorSecret).HasMaxLength(1000);
            e.Property(x => x.PendingTwoFactorSecret).HasMaxLength(1000);
            e.Property(x => x.Role).HasConversion<string>().HasMaxLength(16);
        });
        b.Entity<RefreshToken>(e =>
        {
            e.ToTable(Prefix + "refresh_tokens");
            e.Property(x => x.TokenHash).HasMaxLength(64);
            e.HasIndex(x => x.TokenHash).IsUnique();
            e.HasIndex(x => x.FamilyId);
            e.Property(x => x.CreatedIp).HasMaxLength(64);
            e.Property(x => x.UserAgent).HasMaxLength(300);
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });
        b.Entity<AuditLog>(e =>
        {
            e.ToTable(Prefix + "audit_logs");
            e.Property(x => x.Action).HasMaxLength(64);
            e.Property(x => x.Entity).HasMaxLength(64);
            e.Property(x => x.EntityId).HasMaxLength(64);
            e.Property(x => x.UserName).HasMaxLength(64);
            e.Property(x => x.Ip).HasMaxLength(64);
            e.Property(x => x.Details).HasMaxLength(2000);
            e.HasIndex(x => x.CreatedAt);
        });
        b.Entity<SiteSetting>(e =>
        {
            e.ToTable(Prefix + "site_settings");
            e.HasKey(x => x.Key);
            e.Property(x => x.Key).HasMaxLength(64);
            e.Property(x => x.Value).HasMaxLength(4000);
        });
        b.Entity<MediaFile>(e =>
        {
            e.ToTable(Prefix + "media");
            e.Property(x => x.FileName).HasMaxLength(200);
            e.Property(x => x.ContentType).HasMaxLength(40);
            e.Property(x => x.Alt).HasMaxLength(200);
            e.Property(x => x.Sha256).HasMaxLength(64);
            e.HasIndex(x => x.Sha256);
            e.Property(x => x.Data);
        });

        b.Entity<HeroSlide>(e => { e.ToTable(Prefix + "hero_slides"); e.Property(x => x.Title).HasMaxLength(160); });
        b.Entity<Service>(e =>
        {
            e.ToTable(Prefix + "services");
            e.Property(x => x.Slug).HasMaxLength(120);
            e.HasIndex(x => x.Slug).IsUnique();
            e.Property(x => x.Title).HasMaxLength(120);
            e.Property(x => x.Body).HasMaxLength(20000);
            e.Property(x => x.Highlights).HasMaxLength(2000);
        });
        b.Entity<Stat>(e => e.ToTable(Prefix + "stats"));
        b.Entity<Feature>(e => e.ToTable(Prefix + "features"));
        b.Entity<ProcessStep>(e => e.ToTable(Prefix + "process_steps"));
        b.Entity<Testimonial>(e => { e.ToTable(Prefix + "testimonials"); e.Property(x => x.Text).HasMaxLength(1000); });
        b.Entity<ClientLogo>(e => e.ToTable(Prefix + "client_logos"));
        b.Entity<Faq>(e =>
        {
            e.ToTable(Prefix + "faqs");
            e.Property(x => x.Answer).HasMaxLength(3000);
            e.HasIndex(x => x.ServiceId);
        });
        b.Entity<BlogPost>(e =>
        {
            e.ToTable(Prefix + "blog_posts");
            e.Property(x => x.Slug).HasMaxLength(120);
            e.HasIndex(x => x.Slug).IsUnique();
            e.Property(x => x.Title).HasMaxLength(160);
            e.Property(x => x.Body).HasMaxLength(60000);
            e.HasIndex(x => x.PublishedAt);
        });
        b.Entity<Page>(e =>
        {
            e.ToTable(Prefix + "pages");
            e.Property(x => x.Slug).HasMaxLength(120);
            e.HasIndex(x => x.Slug).IsUnique();
            e.Property(x => x.Body).HasMaxLength(60000);
        });
        b.Entity<Branch>(e => e.ToTable(Prefix + "branches"));
        b.Entity<Redirect>(e =>
        {
            e.ToTable(Prefix + "redirects");
            e.Property(x => x.FromPath).HasMaxLength(300);
            e.HasIndex(x => x.FromPath).IsUnique();
            e.Property(x => x.ToPath).HasMaxLength(300);
        });
        b.Entity<Lead>(e =>
        {
            e.ToTable(Prefix + "leads");
            e.Property(x => x.Type).HasConversion<string>().HasMaxLength(16);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(16);
            e.Property(x => x.FullName).HasMaxLength(120);
            e.Property(x => x.Phone).HasMaxLength(20);
            e.Property(x => x.Email).HasMaxLength(254);
            e.Property(x => x.Message).HasMaxLength(3000);
            e.Property(x => x.Notes).HasMaxLength(4000);
            e.Property(x => x.Ip).HasMaxLength(64);
            e.HasIndex(x => x.CreatedAt);
            e.HasIndex(x => x.Status);
            e.HasIndex(x => x.Ip);
        });
        b.Entity<Shipment>(e =>
        {
            e.ToTable(Prefix + "shipments");
            e.Property(x => x.TrackingCode).HasMaxLength(20);
            e.HasIndex(x => x.TrackingCode).IsUnique();
            e.Property(x => x.CustomerName).HasMaxLength(160);
            e.Property(x => x.InternalNotes).HasMaxLength(2000);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            e.HasMany(x => x.Events).WithOne().HasForeignKey(x => x.ShipmentId).OnDelete(DeleteBehavior.Cascade);
        });
        b.Entity<ShipmentEvent>(e =>
        {
            e.ToTable(Prefix + "shipment_events");
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            e.HasIndex(x => x.ShipmentId);
        });
    }

    private class UtcConverter() : ValueConverter<DateTime, DateTime>(v => v.Kind == DateTimeKind.Utc ? v : v.ToUniversalTime(), v => DateTime.SpecifyKind(v, DateTimeKind.Utc));
    private class NullableUtcConverter() : ValueConverter<DateTime?, DateTime?>(v => v.HasValue ? (v.Value.Kind == DateTimeKind.Utc ? v : v.Value.ToUniversalTime()) : v, v => v.HasValue ? DateTime.SpecifyKind(v.Value, DateTimeKind.Utc) : v);
}
