using MarketingEasy.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace MarketingEasy.Api.Data;

public sealed class MarketingEasyDbContext(DbContextOptions<MarketingEasyDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Store> Stores => Set<Store>();
    public DbSet<Product> Products => Set<Product>();

    public DbSet<StoreCheckout> StoreCheckouts => Set<StoreCheckout>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<StoreCheckout>().HasKey(checkout => checkout.OwnerId);
        modelBuilder.Entity<StoreCheckout>().HasIndex(checkout => checkout.Slug).IsUnique();
        modelBuilder.Entity<StoreCheckout>().Property(checkout => checkout.Slug).HasMaxLength(450);
        modelBuilder.Entity<StoreCheckout>().Property(checkout => checkout.Amount).HasPrecision(18, 2);
        modelBuilder.Entity<StoreCheckout>().HasOne<User>().WithOne().HasForeignKey<StoreCheckout>(checkout => checkout.OwnerId);
        modelBuilder.Entity<User>().HasIndex(user => user.Email).IsUnique();
        modelBuilder.Entity<Store>().HasIndex(store => store.Slug).IsUnique();
        modelBuilder.Entity<Product>().Property(product => product.Price).HasPrecision(18, 2);
        modelBuilder.Entity<Store>()
            .HasOne(store => store.Owner)
            .WithOne(user => user.Store)
            .HasForeignKey<Store>(store => store.OwnerId)
            .OnDelete(DeleteBehavior.Restrict);
        modelBuilder.Entity<Product>()
            .HasOne(product => product.Store)
            .WithMany(store => store.Products)
            .HasForeignKey(product => product.StoreId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}