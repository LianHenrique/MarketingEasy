using System.Security.Claims;
using System.Text.Json;
using MarketingEasy.Api.Contracts;
using MarketingEasy.Api.Data;
using MarketingEasy.Api.Models;
using MarketingEasy.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MarketingEasy.Api.Controllers;

[ApiController]
[Authorize(Roles = "Customer,Seller")]
[Route("api/stores/checkout")]
public sealed class StoreCheckoutController(
    MarketingEasyDbContext db, AsaasService asaas, ITokenService tokens, IConfiguration configuration, IWebHostEnvironment environment) : ControllerBase
{
    private Guid OwnerId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<IActionResult> Get(CancellationToken cancellationToken)
    {
        if (!environment.IsDevelopment()) return NotFound();
        var checkout = await db.StoreCheckouts.AsNoTracking().SingleOrDefaultAsync(item => item.OwnerId == OwnerId, cancellationToken);
        return Ok(new { invoiceUrl = checkout?.InvoiceUrl });
    }

    [HttpPost]
    public async Task<IActionResult> Start(StoreCheckoutRequest request, CancellationToken cancellationToken)
    {
        if (!environment.IsDevelopment()) return NotFound();
        var ownerId = OwnerId;
        if (!await db.Users.AnyAsync(user => user.Id == ownerId, cancellationToken))
            return Unauthorized();

        var plan = new[] { "Essencial", "Profissional", "Premium" }.FirstOrDefault(
            item => item.Equals(request.PaymentPlan?.Trim(), StringComparison.OrdinalIgnoreCase));
        if (plan is null || new[] { request.StoreName, request.StoreSlug, request.Phone, request.AddressStreet,
                request.AddressCity, request.AddressState, request.AddressPostalCode, request.BillingName,
                request.BillingTaxId, request.BillingEmail, request.BillingAddress }.Any(string.IsNullOrWhiteSpace) ||
            !new[] { "Cartão", "Pix", "Boleto" }.Contains(request.PaymentMethod, StringComparer.OrdinalIgnoreCase))
            return BadRequest(new { message = "Preencha os dados da loja, do plano e da cobrança." });

        var price = configuration.GetValue<decimal?>($"Asaas:Plans:{plan}");
        if (price is null or <= 0 or > 9999999999999999.99m || decimal.Round(price.Value, 2) != price.Value || string.IsNullOrWhiteSpace(configuration["Asaas:ApiKey"]))
            return StatusCode(503, new { message = "O pagamento ainda não está configurado no Asaas Sandbox." });

        var slug = request.StoreSlug.Trim().ToLowerInvariant();
        if (slug.Length > 450 || !slug.All(character => char.IsAsciiLetterOrDigit(character) || character == '-'))
            return BadRequest(new { message = "Use apenas letras, números e hífens no identificador da loja." });
        StoreCheckout checkout;
        await using (var transaction = await db.Database.BeginTransactionAsync(cancellationToken))
        {
            await LockOwner(ownerId, cancellationToken);
            if (await db.Stores.AnyAsync(item => item.OwnerId == ownerId || item.Slug == slug, cancellationToken))
                return Conflict(new { message = "Sua conta já possui uma loja ou este endereço já está em uso." });

            var existing = await db.StoreCheckouts.SingleOrDefaultAsync(item => item.OwnerId == ownerId, cancellationToken);
            if (existing is not null)
            {
                if (existing.InvoiceUrl is not null) return Ok(new { existing.InvoiceUrl });
                checkout = existing;
            }
            else
            {
                checkout = new StoreCheckout { OwnerId = ownerId, Slug = slug, Amount = price.Value };
                var store = new Store
                {
                    Id = checkout.Id, OwnerId = ownerId, Slug = slug, Name = request.StoreName.Trim(),
                    Description = request.StoreDescription?.Trim() ?? "", Phone = request.Phone?.Trim(),
                    WhatsApp = request.WhatsApp?.Trim(), InstagramUrl = request.InstagramUrl?.Trim(),
                    FacebookUrl = request.FacebookUrl?.Trim(), TikTokUrl = request.TikTokUrl?.Trim(),
                    WebsiteUrl = request.WebsiteUrl?.Trim(), AddressStreet = request.AddressStreet?.Trim(),
                    AddressNumber = request.AddressNumber?.Trim(), AddressComplement = request.AddressComplement?.Trim(),
                    AddressDistrict = request.AddressDistrict?.Trim(), AddressCity = request.AddressCity?.Trim(),
                    AddressState = request.AddressState?.Trim(), AddressPostalCode = request.AddressPostalCode?.Trim(),
                    BillingName = request.BillingName?.Trim(), BillingTaxId = request.BillingTaxId?.Trim(),
                    BillingEmail = request.BillingEmail?.Trim(), BillingAddress = request.BillingAddress?.Trim(),
                    BillingPostalCode = request.BillingPostalCode?.Trim(), PaymentPlan = plan, PaymentMethod = request.PaymentMethod
                };
                checkout.ApplicationJson = JsonSerializer.Serialize(store);
                db.StoreCheckouts.Add(checkout);
                try { await db.SaveChangesAsync(cancellationToken); }
                catch (DbUpdateException error) when (error.InnerException is Microsoft.Data.SqlClient.SqlException { Number: 2601 or 2627 })
                { return Conflict(new { message = "Este endereço já está reservado para outra loja." }); }
            }

            await transaction.CommitAsync(cancellationToken);
        }

        await using var paymentTransaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await LockOwner(ownerId, cancellationToken);
        await db.Entry(checkout).ReloadAsync(cancellationToken);
        if (db.Entry(checkout).State == EntityState.Detached) return Conflict(new { message = "A solicitação já foi concluída." });
        if (checkout.InvoiceUrl is not null) return Ok(new { checkout.InvoiceUrl });

        try
        {
            var store = JsonSerializer.Deserialize<Store>(checkout.ApplicationJson)!;
            var customer = await asaas.FindOrCreateCustomerAsync(store, cancellationToken);
            var payment = await asaas.FindOrCreateChargeAsync(store, customer, checkout.Amount, cancellationToken);
            if (!MatchesPayment(payment, checkout, customer) ||
                !Uri.TryCreate(payment.InvoiceUrl, UriKind.Absolute, out var invoice) || invoice.Scheme != Uri.UriSchemeHttps)
                return StatusCode(502, new { message = "O Asaas não retornou uma fatura válida para esta solicitação." });

            checkout.CustomerId = customer;
            checkout.PaymentId = payment.Id;
            checkout.InvoiceUrl = invoice.AbsoluteUri;
            await db.SaveChangesAsync(cancellationToken);
            await paymentTransaction.CommitAsync(cancellationToken);
            return Ok(new { checkout.InvoiceUrl });
        }
        catch (HttpRequestException)
        {
            return StatusCode(502, new { message = "Não foi possível criar a cobrança no Asaas Sandbox. Tente novamente." });
        }
    }

    [HttpPost("confirm")]
    public async Task<IActionResult> Confirm(CancellationToken cancellationToken)
    {
        if (!environment.IsDevelopment()) return NotFound();
        var ownerId = OwnerId;
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await LockOwner(ownerId, cancellationToken);
        var owner = await db.Users.FindAsync([ownerId], cancellationToken);
        if (owner is null) return Unauthorized();
        var checkout = await db.StoreCheckouts.SingleOrDefaultAsync(item => item.OwnerId == ownerId, cancellationToken);
        if (checkout?.PaymentId is null)
        {
            if (owner.Role == "Seller" && await db.Stores.AnyAsync(item => item.OwnerId == ownerId && item.IsActive, cancellationToken))
                return Ok(CreateSession(owner));
            return NotFound(new { message = "Nenhuma cobrança foi encontrada para sua conta." });
        }

        AsaasService.Charge payment;
        try { payment = await asaas.GetChargeAsync(checkout.PaymentId, cancellationToken); }
        catch (HttpRequestException) { return StatusCode(502, new { message = "Não foi possível consultar o pagamento no Asaas." }); }
        catch (InvalidOperationException) { return StatusCode(503, new { message = "A integração com o Asaas Sandbox está indisponível." }); }

        if (!MatchesPayment(payment, checkout, checkout.CustomerId!) || payment.Id != checkout.PaymentId)
            return Conflict(new { message = "A cobrança retornada não corresponde à solicitação." });
        if (payment.BillingType == "RECEIVED_IN_CASH" ||
            (payment.Status != "RECEIVED" && (payment.Status != "CONFIRMED" || payment.BillingType == "PIX")))
            return Conflict(new { message = "O pagamento ainda não foi confirmado pelo Asaas." });

        var store = JsonSerializer.Deserialize<Store>(checkout.ApplicationJson)!;
        store.PaymentProviderCustomerId = checkout.CustomerId;
        store.IsActive = true;
        store.SubscriptionStatus = "Active";
        owner.Role = "Seller";
        db.Stores.Add(store);
        db.StoreCheckouts.Remove(checkout);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return Ok(CreateSession(owner));
    }

    private AuthResponse CreateSession(User user) =>
        new(tokens.CreateToken(user), DateTime.UtcNow.AddMinutes(configuration.GetValue<int>("Jwt:ExpiresMinutes", 60)),
            new UserResponse(user.Id, user.Name, user.Email, user.Role));

    private static bool MatchesPayment(AsaasService.Charge payment, StoreCheckout checkout, string customer) =>
        payment.Customer == customer && payment.Value == checkout.Amount &&
        payment.ExternalReference == checkout.Id.ToString("D");

    private Task LockOwner(Guid ownerId, CancellationToken cancellationToken) =>
        db.Database.ExecuteSqlInterpolatedAsync($"""
            DECLARE @result int;
            EXEC @result = sp_getapplock @Resource = {ownerId.ToString("D")}, @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = 15000;
            IF @result < 0 THROW 51000, 'Falha ao bloquear a solicitação de loja.', 1;
            """, cancellationToken);
}
