namespace MarketingEasy.Api.Contracts;

public sealed record RegisterRequest(
    string Name,
    string Email,
    string Password,
    string AccountType,
    string? Phone = null,
    string? TaxId = null,
    string? AddressStreet = null,
    string? AddressNumber = null,
    string? AddressComplement = null,
    string? AddressDistrict = null,
    string? AddressCity = null,
    string? AddressState = null,
    string? AddressPostalCode = null,
    string? StoreName = null,
    string? StoreSlug = null,
    string? StoreDescription = null,
    string? WhatsApp = null,
    string? InstagramUrl = null,
    string? FacebookUrl = null,
    string? TikTokUrl = null,
    string? WebsiteUrl = null,
    string? PaymentPlan = null,
    string? BillingName = null,
    string? BillingTaxId = null,
    string? BillingEmail = null,
    string? BillingPostalCode = null,
    string? BillingAddress = null,
    string? PaymentMethod = null);

public sealed record LoginRequest(string? Email, string Password, string? Cpf = null);
public sealed record AuthResponse(string Token, DateTime ExpiresAtUtc, UserResponse User);
public sealed record UserResponse(Guid Id, string Name, string Email, string Role);
public sealed record ProfileResponse(Guid Id, string Name, string Email, string Role, string? Phone, string? TaxId, string? AddressStreet, string? AddressNumber, string? AddressComplement, string? AddressDistrict, string? AddressCity, string? AddressState, string? AddressPostalCode);