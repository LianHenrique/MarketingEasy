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
    public IActionResult Create() =>
        Conflict(new { message = "A loja é criada após a confirmação do pagamento." });
}
