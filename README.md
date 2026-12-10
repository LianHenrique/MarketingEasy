# MarketingEasy

Plataforma de descoberta de produtos e divulgação de pequenas marcas, conectando consumidores e lojas independentes.

## Modelo de negócio

- **Visitantes e clientes:** podem explorar anúncios e lojas gratuitamente, sem cadastro obrigatório.
- **Clientes cadastrados:** podem salvar dados pessoais e endereço de entrega para facilitar o contato e futuras compras.
- **Lojistas:** cadastram dados comerciais, endereço, canais sociais, plano escolhido e informações de faturamento.
- **Receita:** assinatura de loja e, futuramente, comissão sobre vendas.

## Funcionalidades implementadas nesta etapa

- [x] Interface responsiva de descoberta, busca e categorias.
- [x] Fluxos separados de cadastro de cliente e de loja.
- [x] Endereço de entrega opcional para clientes.
- [x] Cadastro de loja com localização, redes sociais, plano e dados de cobrança.
- [x] Estrutura da API para armazenar os dados dos dois tipos de cadastro.
- [x] Janela de detalhes do anúncio com perfil do vendedor, endereço e links sociais.
- [x] API pública para consultar os dados públicos da loja pelo slug.
- [x] Carregar anúncios reais da API, com busca sem distinção de acentos por nome, descrição, loja ou categoria e navegação entre páginas.
- [ ] Checkout/assinaturas, comissão, webhooks e ativação automática da loja.
- [ ] Migrations, testes, upload de imagens e painel de lojista.

## Tecnologias

- Frontend: React, TypeScript, Vite e CSS.
- Backend: ASP.NET Core 10, Entity Framework Core e SQL Server.
- Autenticação: JWT e BCrypt.

## Executar frontend

Requer Node.js 20 ou superior.

```bash
npm install
cp .env.example .env.local
npm run dev
```

No Windows PowerShell, copie o arquivo com `Copy-Item .env.example .env.local` e ajuste `VITE_API_URL` para a URL local da API.

## Executar API

Requer .NET SDK 10 e SQL Server. Consulte [o guia da API](backend/MarketingEasy.Api/README.md). Configure `appsettings.Development.json` localmente e nunca envie segredos para o Git.

## Importante

O cadastro de loja armazena a escolha do plano e os dados de faturamento, mas **não cobra nem ativa a loja automaticamente**. A integração com um provedor de pagamentos ainda precisa ser feita. Não colete nem armazene dados brutos de cartão. O catálogo público consulta `/api/products` e exibe os produtos publicados por lojas ativas.
