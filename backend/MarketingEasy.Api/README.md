# MarketingEasy API

API em ASP.NET Core 10 com SQL Server, autenticação JWT e Entity Framework Core.

## Requisitos

- .NET SDK 10
- SQL Server local ou em contêiner

## Configuração

1. Copie `appsettings.example.json` para `appsettings.Development.json`.
2. Configure a connection string e uma chave JWT aleatória com pelo menos 32 caracteres.
3. Não envie senhas, chaves, connection strings ou dados de cartão reais para o Git.
4. No frontend, copie `.env.example` para `.env.local` e ajuste `VITE_API_URL` para a URL local exibida pela API.

## Executar

Na pasta `backend/MarketingEasy.Api`:

```bash
dotnet restore
dotnet run
```

Em ambiente de desenvolvimento, a primeira execução cria o banco com `EnsureCreated`. **Atenção:** EnsureCreated não atualiza tabelas de um banco que já existia antes dessas novas colunas. Para uma base local descartável, recrie o banco de desenvolvimento; antes de qualquer dado real, implemente e aplique migrations versionadas.

## Cadastro e perfis

- Cliente: cadastro opcional para navegar; se optar por criar conta, pode informar telefone, documento e endereço de entrega.
- Loja: cadastro separado, com dados do responsável, nome e URL da loja, localização, telefone/WhatsApp, redes sociais, plano escolhido e dados de faturamento.
- O cadastro de loja inicia com `SubscriptionStatus = PendingPayment` e `IsActive = false`. A loja só deve ser ativada após confirmação do pagamento pelo provedor.
- Dados de cartão não são coletados nem armazenados pela API. A integração futura deve usar checkout/tokenização de um provedor de pagamentos.

## Endpoints

| Método | Rota | Acesso |
|---|---|---|
| GET | /health | Público |
| POST | /api/auth/register | Público |
| POST | /api/auth/login | Público |
| GET | /api/auth/me | Autenticado (retorna o perfil e endereço do próprio usuário) |
| GET | /api/stores | Público (somente lojas ativas) |
| GET | /api/stores/{slug} | Público (dados públicos, endereço e redes da loja) |
| POST | /api/stores | Lojista |
| GET | /api/products | Público (somente anúncios ativos) |
| GET | /api/products/{id} | Público (anúncio e dados do vendedor) |
| POST | /api/products | Lojista com loja ativa |

### Exemplo de cadastro de cliente

```json
{
  "name": "Nome do cliente",
  "email": "cliente@email.com",
  "password": "senha-com-8-caracteres",
  "accountType": "customer",
  "phone": "(27) 99999-9999",
  "addressStreet": "Rua Exemplo",
  "addressNumber": "100",
  "addressDistrict": "Centro",
  "addressCity": "Guarapari",
  "addressState": "ES",
  "addressPostalCode": "29200-000"
}
```

### Cadastro de loja

Use `accountType: "seller"` e envie também os campos comerciais, endereço da loja, links sociais, `paymentPlan` (`Essencial`, `Profissional` ou `Premium`) e dados de cobrança (`billingName`, `billingTaxId`, `billingEmail`, `billingAddress`). O cadastro armazena a escolha do plano, mas ainda não inicia cobrança.

## Limitações desta etapa

- Os planos estão cadastrados como opções, mas valores, benefícios, recorrência, checkout e comissão ainda precisam ser definidos e integrados.
- Não existe integração com gateway, webhook ou ativação automática da loja após pagamento.
- O frontend consulta anúncios publicados por lojas ativas com paginação, filtro de categoria e busca sem distinção de acentos. Ao abrir um anúncio, consulta os dados públicos da loja pela API.
- Upload real de imagens, migrations, testes automatizados, moderação e painel administrativo ainda faltam.
