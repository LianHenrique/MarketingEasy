namespace MarketingEasy.Api.Contracts;

public sealed record StoreCheckoutRequest(
    string StoreName, string StoreSlug, string Phone, string AddressStreet, string AddressCity,
    string AddressState, string AddressPostalCode, string BillingName, string BillingTaxId,
    string BillingEmail, string BillingAddress, string PaymentPlan, string PaymentMethod,
    string? StoreDescription, string? WhatsApp, string? InstagramUrl, string? FacebookUrl,
    string? TikTokUrl, string? WebsiteUrl, string? AddressNumber, string? AddressComplement,
    string? AddressDistrict, string? BillingPostalCode);
