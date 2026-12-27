# Eco da Palavra — painel administrativo privado

Este projeto Vercel contém **somente o painel administrativo e sua API**. O site público continua hospedado no GitHub Pages e não utiliza a Vercel para renderizar páginas, artigos, Bíblia, liturgia ou músicas.

## Deploy gratuito

1. Crie um projeto na Vercel conectado ao repositório `JosueSantos/josuesantos.github.io`.
2. Selecione **Root Directory** = `admin-api`.
3. Use o plano Hobby gratuito e mantenha o projeto privado no uso pretendido.
4. Defina as variáveis de ambiente:
   - `ADMIN_BASE_URL`: URL HTTPS do projeto Vercel, sem barra final.
   - `ADMIN_SESSION_SECRET`: valor aleatório com pelo menos 32 bytes.
   - `WP_CLIENT_ID`: Client ID do aplicativo WordPress.com.
   - `WP_CLIENT_SECRET`: Client Secret do aplicativo WordPress.com.
   - `WP_SITE_DOMAIN`: `ecodapalavra8.wordpress.com`.
   - `WP_ALLOWED_EMAIL`: e-mail exato da conta WordPress.com autorizada.
5. No aplicativo do WordPress.com, configure a Redirect URI exatamente como `ADMIN_BASE_URL/api/auth/callback`.
6. Faça o deploy.

Gere um segredo de sessão localmente com `openssl rand -base64 48`. Não o envie por chat nem o comite no GitHub.

## OAuth

O painel usa Authorization Code Flow. O Client Secret e o token WordPress ficam somente no servidor. A sessão é um cookie HttpOnly, Secure, SameSite=Lax, criptografado com AES-256-GCM e com validade de oito horas. O login também confere o e-mail autorizado em `WP_ALLOWED_EMAIL`.

Escopos solicitados: `posts media taxonomy stats users`. O blog é fixado em `WP_SITE_DOMAIN`; o cliente não pode escolher outro site nem chamar endpoints arbitrários.

## Recursos do WordPress.com Free

- Artigos: listar, criar, editar, publicar e salvar rascunhos.
- Categorias e tags: listar e associar.
- Mídia: enviar imagem destacada.
- Indicadores: totais de artigos por status e resumo de estatísticas disponíveis no plano gratuito.
- Resumo do artigo: usado como excerpt/descrição. O editor não promete gravar metatags SEO personalizadas que o plano gratuito não disponibiliza.

O plano gratuito do WordPress.com limita o histórico de estatísticas; o painel deve apresentar o intervalo efetivamente retornado pela API, sem inventar métricas.

## Testes

Execute `npm test` dentro de `admin-api`. A integração real com OAuth exige Client ID/Secret, Redirect URI e variáveis configuradas na Vercel.
