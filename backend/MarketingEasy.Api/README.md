# MarketingEasy API

API inicial em ASP.NET Core 10 com SQL Server, autenticação JWT e Entity Framework Core.

## Requisitos

- .NET SDK 10
- SQL Server local ou em contêiner

## Configuração

1. Copie `appsettings.example.json` para `appsettings.Development.json`.
2. Configure a connection string e uma chave JWT aleatória com pelo menos 32 caracteres.
3. Não envie senhas, chaves ou connection strings reais para o Git.

## Executar

Na pasta `backend/MarketingEasy.Api`:

```bash
dotnet restore
dotnet run
```

Em ambiente de desenvolvimento, a primeira execução cria o banco com `EnsureCreated`. Para produção, substitua esse bootstrap por migrations versionadas antes de publicar.

## Endpoints iniciais

| Método | Rota | Acesso |
|---|---|---|
| GET | /health | Público |
| POST | /api/auth/register | Público |
| POST | /api/auth/login | Público |
| GET | /api/auth/me | Autenticado |
| GET | /api/stores | Público |
| GET | /api/stores/{slug} | Público |
| POST | /api/stores | Lojista |
| GET | /api/products | Público |
| POST | /api/products | Lojista |

O cadastro aceita `accountType: "customer"` ou `"seller"`. Clientes não pagam para navegar. A cobrança recorrente e a comissão por venda ainda não estão integradas; nenhuma transação financeira é processada nesta versão.

## Limitações conhecidas

- Upload real de imagens ainda não foi implementado (por enquanto, produtos recebem URL de imagem).
- Ainda faltam migrations, testes automatizados, moderação, painel administrativo e integração de pagamentos.
- A criação de loja está disponível para contas de lojista; assinatura e comissão deverão ser verificadas no servidor quando o provedor de pagamentos for integrado.
