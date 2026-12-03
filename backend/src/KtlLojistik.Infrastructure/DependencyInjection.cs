using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using KtlLojistik.Application;
using KtlLojistik.Infrastructure.Messaging;
using KtlLojistik.Infrastructure.Persistence;
using KtlLojistik.Infrastructure.Security;

namespace KtlLojistik.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
    {
        var provider = config["Database:Provider"] ?? "SqlServer";
        var cs = config.GetConnectionString("Db");
        if (string.IsNullOrWhiteSpace(cs)) throw new InvalidOperationException("ConnectionStrings:Db tanımlı değil (ortam değişkeni ConnectionStrings__Db).");
        services.AddDbContext<AppDbContext>(o =>
        {
            if (provider == "Sqlite") o.UseSqlite(cs);
            else o.UseSqlServer(cs, sql => sql.MigrationsHistoryTable(AppDbContext.MigrationsTable).EnableRetryOnFailure(3));
        });
        services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());

        // Şifreleme anahtarları veritabanında: uygulama havuzu yeniden başlasa da 2FA anahtarları çözülebilir.
        services.AddDataProtection().SetApplicationName("KtlLojistik").PersistKeysToDbContext<AppDbContext>();

        services.AddSingleton(TimeProvider.System);
        services.AddSingleton(config.GetSection("Jwt").Get<JwtOptions>() ?? new JwtOptions());
        services.AddSingleton(config.GetSection("Smtp").Get<SmtpOptions>() ?? new SmtpOptions());
        services.AddSingleton<IPasswordHasher, PasswordHasher>();
        services.AddSingleton<ITokenService, TokenService>();
        services.AddSingleton<ITotpService, TotpService>();
        services.AddSingleton<ISecretProtector, SecretProtector>();
        services.AddScoped<Seeder>();

        services.AddSingleton<LeadNotificationQueue>();
        services.AddSingleton<ILeadNotifier>(sp => sp.GetRequiredService<LeadNotificationQueue>());
        services.AddHostedService<LeadNotificationWorker>();
        return services;
    }
}
