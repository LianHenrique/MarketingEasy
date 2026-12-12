using System.Net.Http.Json;
using System.Text.Json;
using MarketingEasy.Api.Models;

namespace MarketingEasy.Api.Services;

public sealed class AsaasService(HttpClient httpClient, IConfiguration configuration)
{
    private const string SandboxBaseUrl = "https://api-sandbox.asaas.com/v3/";

    public async Task<string> CreateCustomerAsync(Store store, CancellationToken cancellationToken = default)
    {
        ConfigureClient();

        var payload = new
        {
            name = store.BillingName,
            cpfCnpj = new string((store.BillingTaxId ?? "").Where(char.IsDigit).ToArray()),
            email = store.BillingEmail,
            phone = store.Phone,
            mobilePhone = store.Phone,
            address = store.BillingAddress,
            postalCode = store.BillingPostalCode,
            externalReference = store.Id.ToString(),
            notificationDisabled = false
        };

        using var response = await httpClient.PostAsJsonAsync("customers", payload, cancellationToken);
        var responseBody = await response.Content.ReadAsStringAsync(cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            throw new HttpRequestException(
                $"O Asaas recusou o cadastro do cliente (HTTP {(int)response.StatusCode}). {responseBody}");
        }

        using var document = JsonDocument.Parse(responseBody);
        if (!document.RootElement.TryGetProperty("id", out var idElement) ||
            string.IsNullOrWhiteSpace(idElement.GetString()))
            throw new InvalidOperationException("O Asaas não retornou o identificador do cliente.");

        return idElement.GetString()!;
    }

    public sealed record Charge(string Id, string? InvoiceUrl, string Customer, decimal Value, string Status, string ExternalReference, string BillingType);
    private sealed record ChargeList(Charge[] Data);

    public async Task<string> FindOrCreateCustomerAsync(Store store, CancellationToken cancellationToken)
    {
        ConfigureClient();
        var existing = await GetJsonAsync<JsonElement>($"customers?externalReference={store.Id:D}", cancellationToken);
        if (existing.TryGetProperty("data", out var data) && data.GetArrayLength() > 0)
            return data[0].GetProperty("id").GetString() ?? throw new HttpRequestException("Cliente Asaas inválido.");
        return await CreateCustomerAsync(store, cancellationToken);
    }

    public async Task<Charge> FindOrCreateChargeAsync(Store store, string customer, decimal amount, CancellationToken cancellationToken)
    {
        ConfigureClient();
        var existing = await GetJsonAsync<ChargeList>($"payments?externalReference={store.Id:D}", cancellationToken);
        if (existing.Data.Length > 0)
            return existing.Data.Single();

        var method = store.PaymentMethod?.ToUpperInvariant() switch
        {
            "PIX" => "PIX", "BOLETO" => "BOLETO", "CARTÃO" => "CREDIT_CARD",
            _ => throw new InvalidOperationException("Forma de pagamento inválida.")
        };
        using var response = await httpClient.PostAsJsonAsync("payments", new
        {
            customer, billingType = method, value = amount,
            dueDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(3)).ToString("yyyy-MM-dd"),
            description = $"MarketingEasy – {store.PaymentPlan}",
            externalReference = store.Id.ToString("D")
        }, cancellationToken);
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<Charge>(cancellationToken)
            ?? throw new HttpRequestException("Cobrança Asaas inválida.");
    }

    public async Task<Charge> GetChargeAsync(string id, CancellationToken cancellationToken)
    {
        ConfigureClient();
        return await GetJsonAsync<Charge>($"payments/{Uri.EscapeDataString(id)}", cancellationToken);
    }

    private async Task<T> GetJsonAsync<T>(string url, CancellationToken cancellationToken)
    {
        using var response = await httpClient.GetAsync(url, cancellationToken);
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<T>(cancellationToken)
            ?? throw new HttpRequestException("Resposta inválida do Asaas.");
    }

    private void ConfigureClient()
    {
        var apiKey = configuration["Asaas:ApiKey"];
        if (string.IsNullOrWhiteSpace(apiKey))
            throw new InvalidOperationException("A chave do Asaas Sandbox não está configurada no backend.");
        if (httpClient.BaseAddress is not null) return;
        httpClient.BaseAddress = new Uri(SandboxBaseUrl);
        httpClient.DefaultRequestHeaders.Add("access_token", apiKey);
        httpClient.DefaultRequestHeaders.UserAgent.ParseAdd("MarketingEasy/1.0");
    }
}
