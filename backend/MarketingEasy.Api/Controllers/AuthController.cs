using MarketingEasy.Api.Contracts;
using MarketingEasy.Api.Data;
using MarketingEasy.Api.Models;
using MarketingEasy.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MarketingEasy.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(MarketingEasyDbContext db, ITokenService tokens, IConfiguration configuration) : ControllerBase
{
    [AllowAnonymous]
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name) || string.IsNullOrWhiteSpace(request.Email) ||
            string.IsNullOrWhiteSpace(request.Password) || request.Password.Length < 8)
            return BadRequest(new { message = "Informe nome, e-mail e senha com pelo menos 8 caracteres." });

        var isSeller = request.AccountType?.Trim().Equals("seller", StringComparison.OrdinalIgnoreCase) == true;
        var email = request.Email.Trim().ToLowerInvariant();
        if (await db.Users.AnyAsync(user => user.Email == email))
            return Conflict(new { message = "Este e-mail já está cadastrado." });

        if (isSeller)
        {
            var validPlans = new[] { "Essencial", "Profissional", "Premium" };
            if (string.IsNullOrWhiteSpace(request.StoreName) || string.IsNullOrWhiteSpace(request.StoreSlug) ||
                string.IsNullOrWhiteSpace(request.TaxId) || string.IsNullOrWhiteSpace(request.Phone) ||
                string.IsNullOrWhiteSpace(request.AddressStreet) || string.IsNullOrWhiteSpace(request.AddressCity) ||
                string.IsNullOrWhiteSpace(request.AddressState) || string.IsNullOrWhiteSpace(request.AddressPostalCode) ||
                string.IsNullOrWhiteSpace(request.PaymentPlan) || !validPlans.Contains(request.PaymentPlan, StringComparer.OrdinalIgnoreCase) ||
                string.IsNullOrWhiteSpace(request.BillingName) || string.IsNullOrWhiteSpace(request.BillingTaxId) ||
                string.IsNullOrWhiteSpace(request.BillingEmail) || string.IsNullOrWhiteSpace(request.BillingAddress) ||
                string.IsNullOrWhiteSpace(request.PaymentMethod) || !new[] { "Cartão", "Pix", "Boleto" }.Contains(request.PaymentMethod, StringComparer.OrdinalIgnoreCase))
                return BadRequest(new { message = "Preencha os dados comerciais, localização, plano e informações de cobrança da loja." });

            var slug = request.StoreSlug.Trim().ToLowerInvariant();
            if (await db.Stores.AnyAsync(store => store.Slug == slug))
                return Conflict(new { message = "Este endereço de loja já está em uso." });
        }

        var user = new User
        {
            Name = request.Name.Trim(),
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Role = isSeller ? "Seller" : "Customer",
            Phone = request.Phone?.Trim(),
            TaxId = request.TaxId?.Trim(),
            AddressStreet = request.AddressStreet?.Trim(),
            AddressNumber = request.AddressNumber?.Trim(),
            AddressComplement = request.AddressComplement?.Trim(),
            AddressDistrict = request.AddressDistrict?.Trim(),
            AddressCity = request.AddressCity?.Trim(),
            AddressState = request.AddressState?.Trim(),
            AddressPostalCode = request.AddressPostalCode?.Trim()
        };
        db.Users.Add(user);

        if (isSeller)
        {
            db.Stores.Add(new Store
            {
                Owner = user,
                Name = request.StoreName!.Trim(),
                Slug = request.StoreSlug!.Trim().ToLowerInvariant(),
                Description = request.StoreDescription?.Trim() ?? "",
                Phone = request.Phone?.Trim(),
                WhatsApp = request.WhatsApp?.Trim(),
                InstagramUrl = request.InstagramUrl?.Trim(),
                FacebookUrl = request.FacebookUrl?.Trim(),
                TikTokUrl = request.TikTokUrl?.Trim(),
                WebsiteUrl = request.WebsiteUrl?.Trim(),
                AddressStreet = request.AddressStreet?.Trim(),
                AddressNumber = request.AddressNumber?.Trim(),
                AddressComplement = request.AddressComplement?.Trim(),
                AddressDistrict = request.AddressDistrict?.Trim(),
                AddressCity = request.AddressCity?.Trim(),
                AddressState = request.AddressState?.Trim(),
                AddressPostalCode = request.AddressPostalCode?.Trim(),
                BillingName = request.BillingName?.Trim(),
                BillingTaxId = request.BillingTaxId?.Trim(),
                BillingEmail = request.BillingEmail?.Trim(),
                BillingPostalCode = request.BillingPostalCode?.Trim(),
                BillingAddress = request.BillingAddress?.Trim(),
                PaymentPlan = request.PaymentPlan,
                PaymentMethod = request.PaymentMethod,
                SubscriptionStatus = "PendingPayment",
                IsActive = false
            });
        }

        await db.SaveChangesAsync();
        var expires = DateTime.UtcNow.AddMinutes(configuration.GetValue<int>("Jwt:ExpiresMinutes", 60));
        return Ok(new AuthResponse(tokens.CreateToken(user), expires, new UserResponse(user.Id, user.Name, user.Email, user.Role)));
    }

    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await db.Users.SingleOrDefaultAsync(item => item.Email == email);
        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            return Unauthorized(new { message = "E-mail ou senha inválidos." });

        var expires = DateTime.UtcNow.AddMinutes(configuration.GetValue<int>("Jwt:ExpiresMinutes", 60));
        return Ok(new AuthResponse(tokens.CreateToken(user), expires, new UserResponse(user.Id, user.Name, user.Email, user.Role)));
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<ProfileResponse>> Me()
    {
        var id = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        if (!Guid.TryParse(id, out var userId)) return Unauthorized();
        var user = await db.Users.FindAsync(userId);
        return user is null ? NotFound() : Ok(new ProfileResponse(user.Id, user.Name, user.Email, user.Role, user.Phone, user.TaxId, user.AddressStreet, user.AddressNumber, user.AddressComplement, user.AddressDistrict, user.AddressCity, user.AddressState, user.AddressPostalCode));
    }
}