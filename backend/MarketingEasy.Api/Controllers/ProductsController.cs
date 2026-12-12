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
        if (!IsValidProduct(request))
            return BadRequest(new { message = InvalidProductMessage });
        if (!Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var ownerId))
            return Unauthorized();
        var store = await db.Stores.SingleOrDefaultAsync(item => item.OwnerId == ownerId && item.IsActive);
        if (store is null) return Conflict(new { message = "Sua loja precisa estar ativa após a confirmação do plano para publicar produtos." });

        var product = new Product { StoreId = store.Id };
        ApplyProductDetails(product, request);
        db.Products.Add(product);
        await db.SaveChangesAsync();
        var response = new ProductResponse(product.Id, product.Name, product.Description, product.Category, product.Price, product.ImageUrl, product.CreatedAtUtc, store.Name, store.Slug);
        return Created($"/api/products/{product.Id}", response);
    }

    [Authorize(Roles = "Seller")]
    [HttpGet("mine")]
    public async Task<IActionResult> Mine(CancellationToken cancellationToken)
    {
        if (!Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var ownerId))
            return Unauthorized();

        var store = await db.Stores.AsNoTracking().Where(item => item.OwnerId == ownerId)
            .Select(item => new { item.Name, item.IsActive })
            .SingleOrDefaultAsync(cancellationToken);
        if (store is null)
            return NotFound(new { message = "Nenhuma loja foi encontrada para esta conta." });

        var products = await db.Products.AsNoTracking()
            .Where(product => product.Store.OwnerId == ownerId)
            .OrderByDescending(product => product.CreatedAtUtc)
            .ThenByDescending(product => product.Id)
            .Select(product => new { product.Id, product.Name, product.Description, product.Category, product.Price, product.ImageUrl, product.IsPublished })
            .ToListAsync(cancellationToken);
        return Ok(new { store.Name, store.IsActive, products });
    }

    [Authorize(Roles = "Seller")]
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, CreateProductRequest request, CancellationToken cancellationToken)
    {
        if (!IsValidProduct(request))
            return BadRequest(new { message = InvalidProductMessage });
        if (!Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var ownerId))
            return Unauthorized();

        var product = await db.Products.SingleOrDefaultAsync(
            item => item.Id == id && item.Store.OwnerId == ownerId, cancellationToken);
        if (product is null)
            return NotFound(new { message = "Produto não encontrado." });

        ApplyProductDetails(product, request);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return NotFound(new { message = "Produto não encontrado." });
        }
        return NoContent();
    }

    [Authorize(Roles = "Seller")]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        if (!Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var ownerId))
            return Unauthorized();

        var deleted = await db.Products.Where(item => item.Id == id && item.Store.OwnerId == ownerId)
            .ExecuteDeleteAsync(cancellationToken);
        return deleted == 0 ? NotFound(new { message = "Produto não encontrado." }) : NoContent();
    }

    private const string InvalidProductMessage =
        "Informe nome, categoria, preço válido em reais e uma URL de imagem HTTP ou HTTPS, se houver.";

    private static bool IsValidProduct(CreateProductRequest request) =>
        !string.IsNullOrWhiteSpace(request.Name) && !string.IsNullOrWhiteSpace(request.Category) &&
        request.Price is > 0 and <= 9999999999999999.99m && decimal.Round(request.Price, 2) == request.Price &&
        (string.IsNullOrWhiteSpace(request.ImageUrl) ||
            (Uri.TryCreate(request.ImageUrl.Trim(), UriKind.Absolute, out var image) &&
                (image.Scheme == Uri.UriSchemeHttp || image.Scheme == Uri.UriSchemeHttps)));

    private static void ApplyProductDetails(Product product, CreateProductRequest request)
    {
        product.Name = request.Name.Trim();
        product.Description = request.Description?.Trim() ?? "";
        product.Category = request.Category.Trim();
        product.Price = request.Price;
        product.ImageUrl = string.IsNullOrWhiteSpace(request.ImageUrl) ? null : request.ImageUrl.Trim();
    }
}
