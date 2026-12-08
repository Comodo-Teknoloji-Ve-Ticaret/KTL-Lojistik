IF OBJECT_ID(N'[ktl___EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [ktl___EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK_ktl___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_audit_logs] (
        [Id] bigint NOT NULL IDENTITY,
        [CreatedAt] datetime2 NOT NULL,
        [UserId] uniqueidentifier NULL,
        [UserName] nvarchar(64) NULL,
        [Action] nvarchar(64) NOT NULL,
        [Entity] nvarchar(64) NULL,
        [EntityId] nvarchar(64) NULL,
        [Details] nvarchar(2000) NULL,
        [Ip] nvarchar(64) NULL,
        CONSTRAINT [PK_ktl_audit_logs] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_blog_posts] (
        [Id] uniqueidentifier NOT NULL,
        [Slug] nvarchar(120) NOT NULL,
        [Title] nvarchar(160) NOT NULL,
        [Excerpt] nvarchar(500) NULL,
        [Body] nvarchar(max) NULL,
        [CoverId] uniqueidentifier NULL,
        [Tags] nvarchar(500) NULL,
        [Author] nvarchar(500) NULL,
        [PublishedAt] datetime2 NOT NULL,
        [SeoTitle] nvarchar(500) NULL,
        [SeoDescription] nvarchar(500) NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SortOrder] int NOT NULL,
        [IsActive] bit NOT NULL,
        CONSTRAINT [PK_ktl_blog_posts] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_branches] (
        [Id] uniqueidentifier NOT NULL,
        [Name] nvarchar(500) NOT NULL,
        [City] nvarchar(500) NULL,
        [Address] nvarchar(500) NULL,
        [Phone] nvarchar(500) NULL,
        [Email] nvarchar(500) NULL,
        [Latitude] float NULL,
        [Longitude] float NULL,
        [WorkingHours] nvarchar(500) NULL,
        [IsHeadquarters] bit NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SortOrder] int NOT NULL,
        [IsActive] bit NOT NULL,
        CONSTRAINT [PK_ktl_branches] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_client_logos] (
        [Id] uniqueidentifier NOT NULL,
        [Name] nvarchar(500) NOT NULL,
        [ImageId] uniqueidentifier NULL,
        [Url] nvarchar(500) NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SortOrder] int NOT NULL,
        [IsActive] bit NOT NULL,
        CONSTRAINT [PK_ktl_client_logos] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_data_protection_keys] (
        [Id] int NOT NULL IDENTITY,
        [FriendlyName] nvarchar(500) NULL,
        [Xml] nvarchar(500) NULL,
        CONSTRAINT [PK_ktl_data_protection_keys] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_faqs] (
        [Id] uniqueidentifier NOT NULL,
        [Question] nvarchar(500) NOT NULL,
        [Answer] nvarchar(3000) NOT NULL,
        [Category] nvarchar(500) NULL,
        [ServiceId] uniqueidentifier NULL,
        [ShowOnHome] bit NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SortOrder] int NOT NULL,
        [IsActive] bit NOT NULL,
        CONSTRAINT [PK_ktl_faqs] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_features] (
        [Id] uniqueidentifier NOT NULL,
        [Title] nvarchar(500) NOT NULL,
        [Description] nvarchar(500) NULL,
        [Icon] nvarchar(500) NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SortOrder] int NOT NULL,
        [IsActive] bit NOT NULL,
        CONSTRAINT [PK_ktl_features] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_hero_slides] (
        [Id] uniqueidentifier NOT NULL,
        [Eyebrow] nvarchar(500) NULL,
        [Title] nvarchar(160) NOT NULL,
        [Subtitle] nvarchar(500) NULL,
        [ImageId] uniqueidentifier NULL,
        [CtaText] nvarchar(500) NULL,
        [CtaUrl] nvarchar(500) NULL,
        [Cta2Text] nvarchar(500) NULL,
        [Cta2Url] nvarchar(500) NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SortOrder] int NOT NULL,
        [IsActive] bit NOT NULL,
        CONSTRAINT [PK_ktl_hero_slides] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_leads] (
        [Id] uniqueidentifier NOT NULL,
        [Type] nvarchar(16) NOT NULL,
        [Status] nvarchar(16) NOT NULL,
        [FullName] nvarchar(120) NOT NULL,
        [Company] nvarchar(500) NULL,
        [Phone] nvarchar(20) NULL,
        [Email] nvarchar(254) NULL,
        [ServiceName] nvarchar(500) NULL,
        [Origin] nvarchar(500) NULL,
        [Destination] nvarchar(500) NULL,
        [CargoType] nvarchar(500) NULL,
        [Weight] nvarchar(500) NULL,
        [ShipDate] datetime2 NULL,
        [Message] nvarchar(3000) NULL,
        [Consent] bit NOT NULL,
        [MarketingConsent] bit NOT NULL,
        [Ip] nvarchar(64) NULL,
        [UserAgent] nvarchar(500) NULL,
        [UtmSource] nvarchar(500) NULL,
        [UtmMedium] nvarchar(500) NULL,
        [UtmCampaign] nvarchar(500) NULL,
        [Referrer] nvarchar(500) NULL,
        [LandingPage] nvarchar(500) NULL,
        [Notes] nvarchar(4000) NULL,
        [AssignedToId] uniqueidentifier NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        CONSTRAINT [PK_ktl_leads] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_media] (
        [Id] uniqueidentifier NOT NULL,
        [FileName] nvarchar(200) NOT NULL,
        [ContentType] nvarchar(40) NOT NULL,
        [Size] bigint NOT NULL,
        [Width] int NOT NULL,
        [Height] int NOT NULL,
        [Alt] nvarchar(200) NULL,
        [Sha256] nvarchar(64) NOT NULL,
        [Data] varbinary(max) NOT NULL,
        [UploadedBy] uniqueidentifier NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        CONSTRAINT [PK_ktl_media] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_pages] (
        [Id] uniqueidentifier NOT NULL,
        [Slug] nvarchar(120) NOT NULL,
        [Title] nvarchar(500) NOT NULL,
        [Subtitle] nvarchar(500) NULL,
        [Body] nvarchar(max) NULL,
        [ImageId] uniqueidentifier NULL,
        [ShowInFooter] bit NOT NULL,
        [SeoTitle] nvarchar(500) NULL,
        [SeoDescription] nvarchar(500) NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SortOrder] int NOT NULL,
        [IsActive] bit NOT NULL,
        CONSTRAINT [PK_ktl_pages] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_process_steps] (
        [Id] uniqueidentifier NOT NULL,
        [Title] nvarchar(500) NOT NULL,
        [Description] nvarchar(500) NULL,
        [Icon] nvarchar(500) NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SortOrder] int NOT NULL,
        [IsActive] bit NOT NULL,
        CONSTRAINT [PK_ktl_process_steps] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_redirects] (
        [Id] uniqueidentifier NOT NULL,
        [FromPath] nvarchar(300) NOT NULL,
        [ToPath] nvarchar(300) NOT NULL,
        [IsPermanent] bit NOT NULL,
        [Hits] int NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SortOrder] int NOT NULL,
        [IsActive] bit NOT NULL,
        CONSTRAINT [PK_ktl_redirects] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_services] (
        [Id] uniqueidentifier NOT NULL,
        [Slug] nvarchar(120) NOT NULL,
        [Title] nvarchar(120) NOT NULL,
        [Summary] nvarchar(500) NULL,
        [Body] nvarchar(max) NULL,
        [Icon] nvarchar(500) NULL,
        [ImageId] uniqueidentifier NULL,
        [Highlights] nvarchar(2000) NULL,
        [IsFeatured] bit NOT NULL,
        [SeoTitle] nvarchar(500) NULL,
        [SeoDescription] nvarchar(500) NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SortOrder] int NOT NULL,
        [IsActive] bit NOT NULL,
        CONSTRAINT [PK_ktl_services] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_shipments] (
        [Id] uniqueidentifier NOT NULL,
        [TrackingCode] nvarchar(20) NOT NULL,
        [CustomerName] nvarchar(160) NOT NULL,
        [Origin] nvarchar(500) NULL,
        [Destination] nvarchar(500) NULL,
        [Status] nvarchar(20) NOT NULL,
        [EstimatedDelivery] datetime2 NULL,
        [CargoDescription] nvarchar(500) NULL,
        [InternalNotes] nvarchar(2000) NULL,
        [IsActive] bit NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        CONSTRAINT [PK_ktl_shipments] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_site_settings] (
        [Key] nvarchar(64) NOT NULL,
        [Value] nvarchar(4000) NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [UpdatedBy] uniqueidentifier NULL,
        CONSTRAINT [PK_ktl_site_settings] PRIMARY KEY ([Key])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_stats] (
        [Id] uniqueidentifier NOT NULL,
        [Label] nvarchar(500) NOT NULL,
        [Value] nvarchar(500) NOT NULL,
        [Suffix] nvarchar(500) NULL,
        [Icon] nvarchar(500) NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SortOrder] int NOT NULL,
        [IsActive] bit NOT NULL,
        CONSTRAINT [PK_ktl_stats] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_testimonials] (
        [Id] uniqueidentifier NOT NULL,
        [Name] nvarchar(500) NOT NULL,
        [Company] nvarchar(500) NULL,
        [Text] nvarchar(1000) NOT NULL,
        [Rating] int NOT NULL,
        [ImageId] uniqueidentifier NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SortOrder] int NOT NULL,
        [IsActive] bit NOT NULL,
        CONSTRAINT [PK_ktl_testimonials] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_users] (
        [Id] uniqueidentifier NOT NULL,
        [UserName] nvarchar(64) NOT NULL,
        [FullName] nvarchar(120) NOT NULL,
        [Email] nvarchar(254) NULL,
        [PasswordHash] nvarchar(200) NOT NULL,
        [Role] nvarchar(16) NOT NULL,
        [IsActive] bit NOT NULL,
        [SecurityStamp] nvarchar(64) NOT NULL,
        [FailedLoginCount] int NOT NULL,
        [LockoutEnd] datetime2 NULL,
        [LastLoginAt] datetime2 NULL,
        [MustChangePassword] bit NOT NULL,
        [TwoFactorEnabled] bit NOT NULL,
        [TwoFactorSecret] nvarchar(1000) NULL,
        [PendingTwoFactorSecret] nvarchar(1000) NULL,
        [LastTotpStep] bigint NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        CONSTRAINT [PK_ktl_users] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_shipment_events] (
        [Id] uniqueidentifier NOT NULL,
        [ShipmentId] uniqueidentifier NOT NULL,
        [Status] nvarchar(20) NOT NULL,
        [Location] nvarchar(500) NULL,
        [Description] nvarchar(500) NULL,
        [OccurredAt] datetime2 NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        CONSTRAINT [PK_ktl_shipment_events] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_ktl_shipment_events_ktl_shipments_ShipmentId] FOREIGN KEY ([ShipmentId]) REFERENCES [ktl_shipments] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE TABLE [ktl_refresh_tokens] (
        [Id] uniqueidentifier NOT NULL,
        [UserId] uniqueidentifier NOT NULL,
        [TokenHash] nvarchar(64) NOT NULL,
        [FamilyId] uniqueidentifier NOT NULL,
        [ExpiresAt] datetime2 NOT NULL,
        [RevokedAt] datetime2 NULL,
        [ReplacedById] uniqueidentifier NULL,
        [CreatedIp] nvarchar(64) NULL,
        [UserAgent] nvarchar(300) NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        CONSTRAINT [PK_ktl_refresh_tokens] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_ktl_refresh_tokens_ktl_users_UserId] FOREIGN KEY ([UserId]) REFERENCES [ktl_users] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE INDEX [IX_ktl_audit_logs_CreatedAt] ON [ktl_audit_logs] ([CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE INDEX [IX_ktl_blog_posts_PublishedAt] ON [ktl_blog_posts] ([PublishedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ktl_blog_posts_Slug] ON [ktl_blog_posts] ([Slug]);
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE INDEX [IX_ktl_faqs_ServiceId] ON [ktl_faqs] ([ServiceId]);
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE INDEX [IX_ktl_leads_CreatedAt] ON [ktl_leads] ([CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE INDEX [IX_ktl_leads_Ip] ON [ktl_leads] ([Ip]);
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE INDEX [IX_ktl_leads_Status] ON [ktl_leads] ([Status]);
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE INDEX [IX_ktl_media_Sha256] ON [ktl_media] ([Sha256]);
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ktl_pages_Slug] ON [ktl_pages] ([Slug]);
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ktl_redirects_FromPath] ON [ktl_redirects] ([FromPath]);
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE INDEX [IX_ktl_refresh_tokens_FamilyId] ON [ktl_refresh_tokens] ([FamilyId]);
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ktl_refresh_tokens_TokenHash] ON [ktl_refresh_tokens] ([TokenHash]);
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE INDEX [IX_ktl_refresh_tokens_UserId] ON [ktl_refresh_tokens] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ktl_services_Slug] ON [ktl_services] ([Slug]);
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE INDEX [IX_ktl_shipment_events_ShipmentId] ON [ktl_shipment_events] ([ShipmentId]);
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ktl_shipments_TrackingCode] ON [ktl_shipments] ([TrackingCode]);
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ktl_users_UserName] ON [ktl_users] ([UserName]);
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203174032_Initial'
)
BEGIN
    INSERT INTO [ktl___EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261203174032_Initial', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208205848_DataProtectionKeyXmlMax'
)
BEGIN
    DECLARE @var nvarchar(max);
    SELECT @var = QUOTENAME([d].[name])
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[ktl_data_protection_keys]') AND [c].[name] = N'Xml');
    IF @var IS NOT NULL EXEC(N'ALTER TABLE [ktl_data_protection_keys] DROP CONSTRAINT ' + @var + ';');
    ALTER TABLE [ktl_data_protection_keys] ALTER COLUMN [Xml] nvarchar(max) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208205848_DataProtectionKeyXmlMax'
)
BEGIN
    DECLARE @var1 nvarchar(max);
    SELECT @var1 = QUOTENAME([d].[name])
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[ktl_data_protection_keys]') AND [c].[name] = N'FriendlyName');
    IF @var1 IS NOT NULL EXEC(N'ALTER TABLE [ktl_data_protection_keys] DROP CONSTRAINT ' + @var1 + ';');
    ALTER TABLE [ktl_data_protection_keys] ALTER COLUMN [FriendlyName] nvarchar(max) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [ktl___EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208205848_DataProtectionKeyXmlMax'
)
BEGIN
    INSERT INTO [ktl___EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261208205848_DataProtectionKeyXmlMax', N'10.0.14');
END;

COMMIT;
GO

