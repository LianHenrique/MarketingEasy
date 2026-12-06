namespace MarketingEasy.Api.Contracts;

public sealed record CreateProductRequest(string Name, string Description, string Category, decimal Price, string? ImageUrl);
public sealed record ProductResponse(Guid Id, string Name, string Description, string Category, decimal Price, string? ImageUrl, DateTime CreatedAtUtc, string StoreName, string StoreSlug);
public sealed record CreateStoreRequest(string Name, string Slug, string Description, string? LogoUrl);