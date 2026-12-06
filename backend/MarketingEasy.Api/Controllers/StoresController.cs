using System.Security.Claims;
using MarketingEasy.Api.Contracts;
using MarketingEasy.Api.Data;
using MarketingEasy.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MarketingEasy.Api.Controllers;

[ApiController]
[Route("api/stores")]
public sealed class StoresController(MarketingEasyDbContext db) : ControllerBase
{
    [AllowAnonymous]
    [HttpGet]
    public async Task<ActionResult> List()
    {
        var stores = await db.Stores.AsNoTracking().Where(store => store.IsActive)
            .OrderBy(store => store.Name)
            .Select(store => new { store.Id, store.Name, store.Slug, store.Description, store.LogoUrl, store.AddressCity, store.AddressState })
            .ToListAsync();
        return Ok(stores);
    }

    [AllowAnonymous]
    [HttpGet("{slug}")]
    public async Task<ActionResult> Get(string slug)
    {
        var store = await db.Stores.AsNoTracking().Where(item => item.Slug == slug && item.IsActive)
            .Select(item => new
            {
                item.Id, item.Name, item.Slug, item.Description, item.LogoUrl, item.Phone, item.WhatsApp,
                item.InstagramUrl, item.FacebookUrl, item.TikTokUrl, item.WebsiteUrl,
                item.AddressStreet, item.AddressNumber, item.AddressComplement, item.AddressDistrict,
                item.AddressCity, item.AddressState, item.AddressPostalCode,
                Products = item.Products.Where(product => product.IsPublished).OrderByDescending(product => product.CreatedAtUtc)
                    .Select(product => new ProductResponse(product.Id, product.Name, product.Description, product.Category, product.Price, product.ImageUrl, product.CreatedAtUtc, item.Name, item.Slug))
            }).SingleOrDefaultAsync();
        return store is null ? NotFound() : Ok(store);
    }

    [Authorize(Roles = "Seller")]
    [HttpPost]
    public async Task<ActionResult> Create(CreateStoreRequest request)
    {
        var ownerId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        if (await db.Stores.AnyAsync(store => store.OwnerId == ownerId))
            return Conflict(new { message = "Esta conta já possui uma loja." });
        var slug = request.Slug.Trim().ToLowerInvariant();
        if (await db.Stores.AnyAsync(store => store.Slug == slug))
            return Conflict(new { message = "Este endereço de loja já está em uso." });
        var store = new Store { OwnerId = ownerId, Name = request.Name.Trim(), Slug = slug, Description = request.Description.Trim(), LogoUrl = request.LogoUrl, IsActive = false, SubscriptionStatus = "PendingPayment" };
        db.Stores.Add(store);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(Get), new { slug = store.Slug }, new { store.Id, store.Name, store.Slug, store.Description, store.LogoUrl });
    }
}