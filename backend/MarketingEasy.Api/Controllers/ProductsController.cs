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
            query = query.Where(product => product.Name.Contains(search) || product.Description.Contains(search) || product.Store.Name.Contains(search));
        if (!string.IsNullOrWhiteSpace(category))
            query = query.Where(product => product.Category == category);

        var total = await query.CountAsync();
        var items = await query.OrderByDescending(product => product.CreatedAtUtc)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(product => new ProductResponse(product.Id, product.Name, product.Description, product.Category, product.Price, product.ImageUrl, product.CreatedAtUtc, product.Store.Name, product.Store.Slug))
            .ToListAsync();
        return Ok(new { items, page, pageSize, total });
    }

    [Authorize(Roles = "Seller")]
    [HttpPost]
    public async Task<ActionResult<ProductResponse>> Create(CreateProductRequest request)
    {
        if (request.Price <= 0 || string.IsNullOrWhiteSpace(request.Name))
            return BadRequest(new { message = "Informe um nome e um preço maior que zero." });

        var ownerId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var store = await db.Stores.SingleOrDefaultAsync(item => item.OwnerId == ownerId && item.IsActive);
        if (store is null) return Conflict(new { message = "Crie uma loja ativa antes de publicar produtos." });

        var product = new Product
        {
            StoreId = store.Id,
            Name = request.Name.Trim(),
            Description = request.Description.Trim(),
            Category = request.Category.Trim(),
            Price = request.Price,
            ImageUrl = request.ImageUrl
        };
        db.Products.Add(product);
        await db.SaveChangesAsync();
        var response = new ProductResponse(product.Id, product.Name, product.Description, product.Category, product.Price, product.ImageUrl, product.CreatedAtUtc, store.Name, store.Slug);
        return Created($"/api/products/{product.Id}", response);
    }
}