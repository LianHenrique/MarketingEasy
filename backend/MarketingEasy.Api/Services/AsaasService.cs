using System.Net.Http.Json;
using System.Text.Json;
using MarketingEasy.Api.Models;

namespace MarketingEasy.Api.Services;

public sealed class AsaasService(HttpClient httpClient, IConfiguration configuration)
{
    private const string SandboxBaseUrl = "https://api-sandbox.asaas.com/v3/";

    public async Task<string> CreateCustomerAsync(Store store, CancellationToken cancellationToken = default)
    {
        var apiKey = configuration["Asaas:ApiKey"];
        if (string.IsNullOrWhiteSpace(apiKey))
            throw new InvalidOperationException("A chave do Asaas Sandbox não está configurada no backend.");

        httpClient.BaseAddress ??= new Uri(SandboxBaseUrl);
        httpClient.DefaultRequestHeaders.Remove("access_token");
        httpClient.DefaultRequestHeaders.Add("access_token", apiKey);
        httpClient.DefaultRequestHeaders.UserAgent.ParseAdd("MarketingEasy/1.0");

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
}
