# MarketingEasy

MarketingEasy é uma plataforma de descoberta de produtos e divulgação de pequenas marcas, combinando feed público, vitrines de lojas e ferramentas para lojistas.

## Modelo de negócio

- **Consumidores:** acesso gratuito para descobrir produtos e lojas.
- **Lojistas e criadores:** assinatura para manter a loja ativa.
- **Vendas pela plataforma:** comissão por venda, com regras e percentual a definir.

## Tecnologias

- Frontend: React, TypeScript, Vite e CSS responsivo.
- Backend: ASP.NET Core 10, Entity Framework Core e SQL Server.
- Autenticação: JWT e hash de senha BCrypt.

## Rodar o frontend

Requer Node.js 20 ou superior.

```bash
npm install
npm run dev
```

## Rodar a API

Requer .NET SDK 10 e SQL Server. Consulte [o guia da API](backend/MarketingEasy.Api/README.md). Copie `appsettings.example.json` para `appsettings.Development.json` e configure seus próprios segredos localmente.

## Estado do projeto

- [x] Primeira interface responsiva de descoberta de produtos.
- [x] Busca, categorias, curtidas e itens salvos na demonstração.
- [x] Formulário de publicação local para testar a experiência.
- [x] Estrutura inicial da API, modelos SQL, autenticação JWT e endpoints de lojas/produtos.
- [ ] Conectar o frontend à API.
- [ ] Testes automatizados e migrations de banco.
- [ ] Upload real de imagens e painel de lojista.
- [ ] Assinaturas, comissões, pagamentos e webhooks.
- [ ] Moderação, denúncias e ferramentas administrativas.

**Aviso:** a publicação no frontend ainda é local, sem persistência compartilhada. A API inicial permite cadastro, login, criação de lojas e publicação/consulta de produtos, mas ainda precisa ser executada e validada em ambiente local. Nenhum pagamento é processado nesta versão.
