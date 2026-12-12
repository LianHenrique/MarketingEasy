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
- Clientes podem solicitar uma loja pela mesma conta. A API cria a loja e libera as funções de lojista quando o pagamento é confirmado pelo Asaas Sandbox.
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
| GET | /api/stores/checkout | Conta autenticada em Development |
| POST | /api/stores/checkout | Conta autenticada em Development |
| POST | /api/stores/checkout/confirm | Conta autenticada em Development |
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

### Abertura de loja em Sandbox

Em uma base existente, aplique primeiro [o script da tabela de solicitações](Data/sql/001-store-checkouts.sql) ao banco local. Em uma base nova, o EF cria a tabela na inicialização.

Configure a chave Sandbox em `Asaas:ApiKey` e o preço avulso de cada plano em `Asaas:Plans:Essencial`, `Asaas:Plans:Profissional` e `Asaas:Plans:Premium`, usando configuração local ou variáveis de ambiente. Entre como cliente, escolha **Abrir minha loja**, pague na fatura de teste e retorne a **Minha conta** para verificar o pagamento.

O login aceita `email` ou `cpf` junto com `password`. Se o CPF estiver associado a mais de uma conta, use o e-mail.

## Limitações desta etapa

- O Sandbox usa a cobrança avulsa configurada para cada plano. Benefícios, recorrência e comissão ainda precisam ser definidos.
- A abertura de loja está disponível em Development e consulta o pagamento diretamente no Asaas Sandbox quando o cliente escolhe **Verificar pagamento**. O fluxo de assinatura recorrente e webhooks continua pendente.
- O frontend consulta anúncios publicados por lojas ativas com paginação, filtro de categoria e busca sem distinção de acentos. Ao abrir um anúncio, consulta os dados públicos da loja pela API.
- Upload real de imagens, migrations, testes automatizados, moderação e painel administrativo ainda faltam.
