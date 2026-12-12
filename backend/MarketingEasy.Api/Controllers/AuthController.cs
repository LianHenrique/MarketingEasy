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
        if (isSeller)
            return Conflict(new { message = "Entre com uma conta de cliente e conclua o pagamento para abrir a loja." });

        var email = request.Email.Trim().ToLowerInvariant();
        if (await db.Users.AnyAsync(user => user.Email == email))
            return Conflict(new { message = "Este e-mail já está cadastrado." });

        var user = new User
        {
            Name = request.Name.Trim(),
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Role = "Customer",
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

        await db.SaveChangesAsync();
        var expires = DateTime.UtcNow.AddMinutes(configuration.GetValue<int>("Jwt:ExpiresMinutes", 60));
        return Ok(new AuthResponse(tokens.CreateToken(user), expires, new UserResponse(user.Id, user.Name, user.Email, user.Role)));
    }

    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Password) ||
            string.IsNullOrWhiteSpace(request.Email) == string.IsNullOrWhiteSpace(request.Cpf))
            return BadRequest(new { message = "Informe um e-mail ou CPF e a senha." });

        User? user;
        if (!string.IsNullOrWhiteSpace(request.Cpf))
        {
            var cpf = request.Cpf.Trim().Replace(".", "").Replace("-", "").Replace(" ", "");
            if (cpf.Length != 11 || !cpf.All(char.IsAsciiDigit))
                return BadRequest(new { message = "Informe um CPF com 11 dígitos." });

            var matches = await db.Users.Where(item => item.TaxId != null &&
                    item.TaxId.Replace(".", "").Replace("-", "").Replace(" ", "") == cpf)
                .Take(2).ToListAsync();
            user = matches.Count == 1 ? matches[0] : null;
        }
        else
        {
            var email = request.Email!.Trim().ToLowerInvariant();
            user = await db.Users.SingleOrDefaultAsync(item => item.Email == email);
        }

        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            return Unauthorized(new { message = "Dados de acesso inválidos. Se usou CPF, tente com seu e-mail." });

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