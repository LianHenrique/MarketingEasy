IF OBJECT_ID(N'dbo.StoreCheckouts', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.StoreCheckouts (
        OwnerId uniqueidentifier NOT NULL PRIMARY KEY,
        Id uniqueidentifier NOT NULL,
        Slug nvarchar(450) NOT NULL,
        ApplicationJson nvarchar(max) NOT NULL,
        Amount decimal(18, 2) NOT NULL,
        CustomerId nvarchar(max) NULL,
        PaymentId nvarchar(max) NULL,
        InvoiceUrl nvarchar(max) NULL,
        CONSTRAINT FK_StoreCheckouts_Users_OwnerId FOREIGN KEY (OwnerId) REFERENCES dbo.Users (Id) ON DELETE CASCADE
    );
    CREATE UNIQUE INDEX IX_StoreCheckouts_Slug ON dbo.StoreCheckouts (Slug);
END;
