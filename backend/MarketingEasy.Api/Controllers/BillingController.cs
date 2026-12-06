using System.Security.Claims;
using MarketingEasy.Api.Data;
using MarketingEasy.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MarketingEasy.Api.Controllers;

[ApiController]
[Route("api/billing")]
[Authorize(Roles = "Seller")]
public sealed class BillingController(MarketingEasyDbContext db, AsaasService asaas) : ControllerBase
{
    [HttpPost("asaas/customer")]
    public async Task<IActionResult> CreateOrReuseAsaasCustomer(CancellationToken cancellationToken)
    {
        var ownerIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(ownerIdValue, out var ownerId))
            return Unauthorized();

        var store = await db.Stores.SingleOrDefaultAsync(
            item => item.OwnerId == ownerId, cancellationToken);

        if (store is null)
            return NotFound(new { message = "Nenhuma loja foi encontrada para esta conta." });

        if (string.IsNullOrWhiteSpace(store.BillingName) ||
            string.IsNullOrWhiteSpace(store.BillingTaxId) ||
            string.IsNullOrWhiteSpace(store.BillingEmail))
            return BadRequest(new { message = "Complete nome/razão social, CPF/CNPJ e e-mail de cobrança antes de continuar." });

        if (!string.IsNullOrWhiteSpace(store.PaymentProviderCustomerId))
            return Ok(new
            {
                customerId = store.PaymentProviderCustomerId,
                message = "O cliente já está cadastrado no Asaas."
            });

        try
        {
            var customerId = await asaas.CreateCustomerAsync(store, cancellationToken);
            store.PaymentProviderCustomerId = customerId;
            await db.SaveChangesAsync(cancellationToken);

            return Ok(new
            {
                customerId,
                message = "Cliente cadastrado no Asaas Sandbox com sucesso."
            });
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new { message = ex.Message });
        }
        catch (HttpRequestException ex)
        {
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                message = "Não foi possível cadastrar o cliente no Asaas.",
                detail = ex.Message
            });
        }
    }
}
