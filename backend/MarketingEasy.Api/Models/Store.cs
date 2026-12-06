namespace MarketingEasy.Api.Models;

public sealed class Store
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OwnerId { get; set; }
    public User Owner { get; set; } = null!;
    public string Name { get; set; } = "";
    public string Slug { get; set; } = "";
    public string Description { get; set; } = "";
    public string? LogoUrl { get; set; }
    public string? Phone { get; set; }
    public string? WhatsApp { get; set; }
    public string? InstagramUrl { get; set; }
    public string? FacebookUrl { get; set; }
    public string? TikTokUrl { get; set; }
    public string? WebsiteUrl { get; set; }
    public string? AddressStreet { get; set; }
    public string? AddressNumber { get; set; }
    public string? AddressComplement { get; set; }
    public string? AddressDistrict { get; set; }
    public string? AddressCity { get; set; }
    public string? AddressState { get; set; }
    public string? AddressPostalCode { get; set; }
    public string? BillingName { get; set; }
    public string? BillingTaxId { get; set; }
    public string? BillingEmail { get; set; }
    public string? BillingPostalCode { get; set; }
    public string? BillingAddress { get; set; }
    public string? PaymentPlan { get; set; }
    public string? PaymentMethod { get; set; }
    public string SubscriptionStatus { get; set; } = "Pending";
    public string? PaymentProviderCustomerId { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public ICollection<Product> Products { get; set; } = new List<Product>();
}