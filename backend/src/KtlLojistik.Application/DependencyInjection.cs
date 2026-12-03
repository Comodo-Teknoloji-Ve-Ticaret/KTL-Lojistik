using Microsoft.Extensions.DependencyInjection;
using KtlLojistik.Domain;

namespace KtlLojistik.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services
            .AddScoped<AccessGuard>()
            .AddScoped<AuthService>()
            .AddScoped<UserService>()
            .AddScoped<SettingsService>()
            .AddScoped<MediaService>()
            .AddScoped<LeadService>()
            .AddScoped<ShipmentService>()
            .AddScoped<DashboardService>()
            .AddScoped<AuditService>()
            .AddScoped<PublicService>();

        Content<HeroSlide, HeroSlideDefinition>(services);
        Content<Service, ServiceDefinition>(services);
        Content<Stat, StatDefinition>(services);
        Content<Feature, FeatureDefinition>(services);
        Content<ProcessStep, ProcessStepDefinition>(services);
        Content<Testimonial, TestimonialDefinition>(services);
        Content<ClientLogo, ClientLogoDefinition>(services);
        Content<Faq, FaqDefinition>(services);
        Content<BlogPost, BlogPostDefinition>(services);
        Content<Page, PageDefinition>(services);
        Content<Branch, BranchDefinition>(services);
        Content<Redirect, RedirectDefinition>(services);
        return services;
    }

    private static void Content<T, TDef>(IServiceCollection s) where T : ContentEntity, new() where TDef : ContentDefinition<T>
    {
        s.AddSingleton<ContentDefinition<T>, TDef>();
        s.AddScoped<ContentService<T>>();
    }
}
