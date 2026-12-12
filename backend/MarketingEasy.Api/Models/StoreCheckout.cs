namespace MarketingEasy.Api.Models;

public sealed class StoreCheckout
{
    public Guid OwnerId { get; set; }
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Slug { get; set; } = "";
    public string ApplicationJson { get; set; } = "";
    public decimal Amount { get; set; }
    public string? CustomerId { get; set; }
    public string? PaymentId { get; set; }
    public string? InvoiceUrl { get; set; }
}
