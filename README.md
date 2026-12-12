# Geometral — Vercel + Neon

Site português de pintura e acabamentos. Next.js App Router, React, PostgreSQL Neon e Vercel Blob privado. Preserva a identidade visual, as secções, o simulador de 672 combinações e as três publicações Instagram do Sites.

## Desenvolvimento

Node 22, npm e package-lock.json. Copiar .env.example para .env.local com valores do ambiente de desenvolvimento, nunca de produção.

- `npm ci`
- `npm run dev`
- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run build`

## Base de dados

Esquema PostgreSQL em db/schema.ts; migrações versionadas em drizzle-postgres/. Gerar com `npm run db:generate` e aplicar com `node --env-file=.env.production.local scripts/migrate.mjs`, usando DATABASE_URL_UNPOOLED. Nunca executar migrações a cada request. O diretório drizzle/ mantém apenas o histórico SQLite do site original, não é usado nesta aplicação.

A ligação de produção é gerida pela integração Neon na Vercel. A branch migration-validation é isolada e reservada para testes. Não apontar Preview ou testes à produção.

## Administração

- `/admin`: novidades, imagem, rascunho/publicado, edição e eliminação, escolha entre Novidades e destaques/serviços/inspiração/sobre da página inicial.
- `/equipa`: pedidos e fotografias dos clientes.
- Primeiro acesso: o proprietário consulta GEOMETRAL_SETUP_TOKEN nas variáveis privadas do projeto Vercel e introduz a chave no formulário com um utilizador e palavra-passe próprios (mínimo 14 caracteres). Não há palavra-passe padrão. Após criar a primeira conta, a configuração fecha no servidor e a variável pode ser removida.
- Sessões opacas de oito horas, cookie HttpOnly/Secure/SameSite=Strict, token guardado apenas como hash no Neon. Todos os acessos privados verificam a sessão no servidor. Sem entrada demo, mesmo em desenvolvimento.
- Textos das novidades são texto simples, escapado pelo React. Não há HTML livre. Uma novidade só aparece no destino selecionado; rascunhos e respetivas imagens não são públicos.
- As três publicações originais Instagram são preservadas. Novos conteúdos podem ser publicados diretamente no painel; não há sincronização automática do perfil.

## Fotografias e pedidos

Fotografias de clientes são reencodadas no navegador (até 1600px e 1 MB cada), validadas e novamente descodificadas no servidor, armazenadas no Blob privado. Máximo três fotografias, corpo total abaixo de 3,5 MB. Não há URLs públicas para fotografias de clientes. Novidades aceitam JPG/PNG/WebP até 3 MB, reencodados para JPEG. Apenas imagens de publicações publicadas são servidas ao público.

Pedidos expiram após 90 dias. APIs bloqueiam acesso imediatamente após expiração; limpeza física oportunista de até dez pedidos em cada listagem/envio. Sem envio automático de mensagens: WhatsApp abre com o pedido e exige confirmação do cliente.

## Testes de integração

`node --env-file=.env.test.local tests/vercel.integration.mjs` contra `localhost:3100`, produção Next.js iniciada com variáveis de teste. O script exige explicitamente o hostname da branch de validação, usa conta aleatória e dados artificiais, testa autenticação/CSRF/uploads/publicação/mobile e elimina os dados criados. O Blob de Preview é separado. Instalar o Chromium com `npx playwright install chromium` quando necessário.

## Publicação

GitHub privado danilorcsilva/geometral-vercel. Vercel geometral-vercel, branch de produção main. Aplicar migrações testadas antes de publicar. `/api/health` confirma ligação ao esquema Neon sem expor credenciais; não substitui os testes dos fluxos.

O Site original permanece independente e não foi modificado pela migração. Fonte inicial: 6a74ea81adaf2572492d7e85d21d4b9a3281f6e4. Em 14/09/2026, consultas ao D1 original confirmaram enquiries=0 e staff=0; não havia pedidos/contas para importar. Objetos R2 sem referência a pedidos não foram transferidos.

Não alterar DNS de geometral.pt sem instrução explícita. As variáveis .env*, chaves e tokens nunca entram no Git.

## Texturas do simulador

32 cores e sete acabamentos, com limewash e velatura com esponja em destaque. As amostras e as paredes partilham a mesma renderização; a seleção acompanha o pedido privado. O identificador `cal` mantém compatibilidade com escolhas anteriores.

## Nova página principal (12 dezembro 2026)

A raiz `/` serve `public/site-geometral/index.html` através de um rewrite `beforeFiles` do Next.js. É a versão HTML fornecida pelo proprietário, com fotografias, logótipos, tipografia, cores e organização preservados. Os assets base64 foram extraídos para ficheiros locais; CSS e JavaScript estão junto do documento. Alterar estes ficheiros para atualizar esta página, não `app/page.tsx` (implementação anterior conservada).

Os botões preenchem WhatsApp/e-mail; o cliente confirma o envio nessas aplicações. O novo formulário não grava pedidos na base de dados. O simulador existente continua em `/simulador`, com o seu fluxo de pedidos privados. `/admin`, `/equipa`, `/novidades` e as APIs mantêm-se. Conteúdo CMS direcionado às secções da homepage anterior não é inserido automaticamente neste documento; `/novidades` continua ligado ao painel. O domínio geometral.pt não é alterado por esta publicação.
