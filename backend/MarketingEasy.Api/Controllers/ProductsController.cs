using System.Security.Claims;
using MarketingEasy.Api.Contracts;
using MarketingEasy.Api.Data;
using MarketingEasy.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MarketingEasy.Api.Controllers;

[ApiController]
[Route("api/products")]
public sealed class ProductsController(MarketingEasyDbContext db) : ControllerBase
{
    [AllowAnonymous]
    [HttpGet]
    public async Task<ActionResult> List([FromQuery] string? search, [FromQuery] string? category, [FromQuery] int page = 1, [FromQuery] int pageSize = 24)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 60);
        var query = db.Products.AsNoTracking().Where(product => product.IsPublished && product.Store.IsActive);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            const string searchCollation = "Latin1_General_100_CI_AI";
            query = query.Where(product =>
                EF.Functions.Collate(product.Name, searchCollation).Contains(term) ||
                EF.Functions.Collate(product.Description, searchCollation).Contains(term) ||
                EF.Functions.Collate(product.Store.Name, searchCollation).Contains(term) ||
                EF.Functions.Collate(product.Category, searchCollation).Contains(term));
        }
        if (!string.IsNullOrWhiteSpace(category))
            query = query.Where(product => product.Category == category);

        var cancellationToken = HttpContext.RequestAborted;
        var total = await query.CountAsync(cancellationToken);
        var offset = ((long)page - 1) * pageSize;
        if (offset >= total)
            return Ok(new { items = Array.Empty<ProductResponse>(), page, pageSize, total });

        var items = await query.OrderByDescending(product => product.CreatedAtUtc)
            .ThenByDescending(product => product.Id)
            .Skip((int)offset).Take(pageSize)
            .Select(product => new ProductResponse(product.Id, product.Name, product.Description, product.Category, product.Price, product.ImageUrl, product.CreatedAtUtc, product.Store.Name, product.Store.Slug))
            .ToListAsync(cancellationToken);
        return Ok(new { items, page, pageSize, total });
    }

    [AllowAnonymous]
    [HttpGet("{id:guid}")]
    public async Task<ActionResult> Get(Guid id)
    {
        var item = await db.Products.AsNoTracking()
            .Where(product => product.Id == id && product.IsPublished && product.Store.IsActive)
            .Select(product => new
            {
                Product = new ProductResponse(product.Id, product.Name, product.Description, product.Category, product.Price, product.ImageUrl, product.CreatedAtUtc, product.Store.Name, product.Store.Slug),
                Store = new
                {
                    product.Store.Name, product.Store.Slug, product.Store.Description, product.Store.LogoUrl,
                    product.Store.Phone, product.Store.WhatsApp, product.Store.InstagramUrl, product.Store.FacebookUrl,
                    product.Store.TikTokUrl, product.Store.WebsiteUrl, product.Store.AddressStreet,
                    product.Store.AddressNumber, product.Store.AddressComplement, product.Store.AddressDistrict,
                    product.Store.AddressCity, product.Store.AddressState, product.Store.AddressPostalCode
                }
            }).SingleOrDefaultAsync();
        return item is null ? NotFound() : Ok(item);
    }

    [Authorize(Roles = "Seller")]
    [HttpPost]
    public async Task<ActionResult<ProductResponse>> Create(CreateProductRequest request)
    {
        if (request.Price <= 0 || string.IsNullOrWhiteSpace(request.Name))
            return BadRequest(new { message = "Informe um nome e um preço maior que zero." });

        var ownerId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var store = await db.Stores.SingleOrDefaultAsync(item => item.OwnerId == ownerId && item.IsActive);
        if (store is null) return Conflict(new { message = "Sua loja precisa estar ativa após a confirmação do plano para publicar produtos." });

        var product = new Product
        {
            StoreId = store.Id, Name = request.Name.Trim(), Description = request.Description.Trim(),
            Category = request.Category.Trim(), Price = request.Price, ImageUrl = request.ImageUrl
        };
        db.Products.Add(product);
        await db.SaveChangesAsync();
        var response = new ProductResponse(product.Id, product.Name, product.Description, product.Category, product.Price, product.ImageUrl, product.CreatedAtUtc, store.Name, store.Slug);
        return Created($"/api/products/{product.Id}", response);
    }
}