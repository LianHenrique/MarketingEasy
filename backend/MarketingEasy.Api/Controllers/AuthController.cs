using System.Security.Claims;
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
        if (string.IsNullOrWhiteSpace(request.Name) || string.IsNullOrWhiteSpace(request.Email) || request.Password.Length < 8)
            return BadRequest(new { message = "Informe nome, e-mail e senha com pelo menos 8 caracteres." });

        var role = request.AccountType.Trim().Equals("seller", StringComparison.OrdinalIgnoreCase) ? "Seller" : "Customer";
        var email = request.Email.Trim().ToLowerInvariant();
        if (await db.Users.AnyAsync(user => user.Email == email))
            return Conflict(new { message = "Este e-mail já está cadastrado." });

        var user = new User
        {
            Name = request.Name.Trim(),
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Role = role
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
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await db.Users.SingleOrDefaultAsync(item => item.Email == email);
        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            return Unauthorized(new { message = "E-mail ou senha inválidos." });

        var expires = DateTime.UtcNow.AddMinutes(configuration.GetValue<int>("Jwt:ExpiresMinutes", 60));
        return Ok(new AuthResponse(tokens.CreateToken(user), expires, new UserResponse(user.Id, user.Name, user.Email, user.Role)));
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserResponse>> Me()
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(id, out var userId)) return Unauthorized();
        var user = await db.Users.FindAsync(userId);
        return user is null ? NotFound() : Ok(new UserResponse(user.Id, user.Name, user.Email, user.Role));
    }
}