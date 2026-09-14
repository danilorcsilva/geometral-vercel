# Geometral — proposta de website

Website de apresentação em português, com 15 secções, navegação móvel e contacto direto por WhatsApp. O estúdio recolhe pedidos e fotografias apenas após autorização no formulário. Os links abrem a aplicação WhatsApp e não enviam mensagens automaticamente.

## Desenvolvimento

- `npm.cmd install`
- `npm.cmd run dev`
- `npm.cmd run build`
- `npm.cmd run lint`

## Conteúdos

Contactos e categorias de serviços consultados em https://geometral.pt, /servicos e /galeria em 2026-09-09. Não foram reproduzidos testemunhos, contagens ou portefólios sem comprovação. Contacto: +351 912 714 277; geral@geometral.pt. A disponibilidade fora de Lisboa depende de confirmação.

Imagens ilustrativas Pexels, identificadas na galeria, sem alegar obras realizadas:
- Dmitry Zvolskiy: https://www.pexels.com/photo/modern-minimalist-living-room-with-beige-sofa-28576394/
- Olga Minkina: https://www.pexels.com/photo/home-interior-design-with-green-12164180/
- Lisa Anna: https://www.pexels.com/photo/living-room-with-beige-walls-19836805/
- Licença: https://www.pexels.com/license/

A publicação Sites é privada. O domínio geometral.pt não foi alterado. Navegação, FAQ e links foram revistos no código; não foi executado teste interativo em navegador nem envio real pelo WhatsApp.

## Validação

Build de produção e TypeScript concluídos. Lint dos ficheiros da aplicação sem erros. O lint global do starter apresenta ocorrências nos componentes Shadcn fornecidos; não foram alterados componentes de terceiros não usados. O gestor de pacotes reporta avisos no conjunto de dependências; não foi aplicada atualização forçada do starter. Drizzle ORM e Kit são ferramentas de desenvolvimento para gerar migrações, não entram no runtime.

## Estúdio de cor e pedidos (setembro de 2026)

O estúdio substitui a edição de fotografias por três ambientes preparados (sala, quarto, cozinha), 24 referências digitais de cor e seis acabamentos: mate, acetinado, areado fino, efeito cal, estuque decorativo e metalizado suave. As máscaras são definidas no catálogo e não executam deteção nem descarregam modelos. Imagens originais geradas com imagegen; máscaras e materiais revistos em imagens renderizadas locais. As simulações não são códigos oficiais de fabricantes nem promessa de correspondência física.

Referências consultadas em 2026-09-09/10:
- https://cin.com/deco/pt/pt/catalogo-interiores-1
- https://cin.com/deco/pt/pt/saiba-como-escolher-a-tinta-indicada-para-cada-divisao-e-tipo-de-necessidade
- https://tintasrobbialac.pt/catalogo/efeitos-decorativos?p=1

### Fluxo

1. O cliente escolhe ambiente, cor e acabamento. Não carrega fotos para recolorir.
2. Abaixo, pode anexar até três fotografias, além de nome, contacto, localização e observações. O cliente não necessita de conta.
3. A aplicação reencoda as fotografias para JPEG (sem EXIF), até 1600 px. O servidor limita o corpo e valida extensão, MIME, assinatura, dimensões e campos. Só depois grava os objetos privados em R2 e os metadados em D1.
4. O botão WhatsApp inclui um link `/pedidos/:id`. A aplicação não envia mensagens automaticamente. A equipa inicia sessão e vê a combinação reproduzida e as fotos originais.
5. Os pedidos expiram após 90 dias. As APIs deixam de os servir imediatamente nessa data; a remoção física é oportunista, até dez registos expirados por consulta da listagem ou novo envio. Não há cron de retenção. A equipa pode eliminar imediatamente pedido e fotografias.

### Acesso e ambientes

- `/equipa`: utilizador e palavra-passe próprios, verificados no servidor; sessão opaca aleatória em cookie HttpOnly, Secure em produção, SameSite=Strict, validade de oito horas. D1 guarda só o hash do token.
- Primeiro acesso: apenas o proprietário identificado pelo cabeçalho de identidade da plataforma e `GEOMETRAL_OWNER_EMAIL` pode criar a conta inicial. Nunca há credenciais padrão. O proprietário define a palavra-passe na interface; só o hash PBKDF2-SHA256 com salt aleatório é guardado (100000 iterações, mínimo 14 caracteres). Proteção contra tentativas repetidas e pedidos entre origens.
- `GEOMETRAL_OWNER_EMAIL` é configurada em Sites, não no repositório. Alterar esta configuração não substitui uma conta já criada.
- Em desenvolvimento Vite (`import.meta.env.DEV`) e hostname localhost, entrada demo direta; `/pedidos/demo` mostra um exemplo sem inserir dados. No build de produção esse acesso não existe. Não habilitar demo por parâmetro, cookie do cliente ou variável pública.
- Todas as leituras de pedidos e imagens exigem sessão. O link aleatório não é uma autorização. Fotografias não têm URLs públicas nem cache partilhada. Dados pessoais não aparecem em metadados sociais.
- A publicação Sites continua privada ao proprietário. Para clientes externos, é necessário alterar explicitamente o acesso do Site para público; a autenticação da área Geometral continuará separada.

### Persistência

`.openai/hosting.json`: D1 `DB` e R2 `PHOTOS`; recursos reais geridos por Sites. Esquema `db/schema.ts`, migrações Drizzle em `drizzle/`. Não criar tabelas durante requests. Não guardar fotografias nem pedidos no localStorage. Não colocar fixtures locais no deploy.

### Verificação

- `node --experimental-strip-types --test tests/room-studio.test.mjs`: 432 combinações válidas, renderização e preservação do mobiliário, materiais distintos, validação de JPEG e formulário, hashes de palavra-passe.
- `npx.cmd tsc --noEmit`, lint direcionado e `npm.cmd run build`.
- `node tests/enquiries.integration.mjs`: apenas contra Wrangler em localhost:8787 com DB/R2 de teste isolados. Verifica demo desativada no build, configuração inicial autorizada, login válido/inválido, upload inválido/válido, persistência, acesso anónimo bloqueado a pedidos e imagens, CSRF, eliminação e logout. Usa proprietário `owner@example.invalid` exclusivamente local e palavra-passe aleatória que não é impressa.
- Testes de interface em navegador/telemóvel e envio real pelo WhatsApp não foram executados. Validação visual das três imagens recoloridas realizada diretamente nos artefactos locais.
- Componentes antigos de deteção permanecem fora da árvore de importação da página; não são enviados para o navegador. `tests/worker-build.test.mjs` verifica esta fronteira no build.

## Identidade visual (10 de setembro de 2026)

Marca GA refinada a partir da imagem enviada pelo proprietário, com fundo transparente real. Mantém tijolos, monograma entrelaçado e amarelo/dourado, azul e vermelho. Tipografia HTML separada mostra Geometral e Acabamentos para leitura nítida. Interface em azul profundo, dourado nos destaques e pequenos apontamentos vermelhos; as cores das amostras de tinta não foram alteradas.

Instagram no rodapé: https://www.instagram.com/geometral.acabamentos/. O perfil não carregou no acesso de pesquisa e não foram encontrados posts verificáveis. Não foram reutilizados posts, testemunhos ou métricas do Instagram.

Imagem editada com image_gen integrado. Prompt: refinar o monograma GA de tijolos da referência, conservar silhueta e entrelaçamento, dourado no topo/esquerda, azul à direita e salpicos vermelhos na base; remover texto e telefone; isolar símbolo em PNG com transparência alpha real, incluindo espaços interiores, sem fundo ou novos elementos. Asset de aplicação: public/images/brand/geometral-ga.png.

## Ordem da página e rodapé

Simulador imediatamente após a abertura; apresentação da Geometral como última secção antes do rodapé. Rodapé com email, telefone, Instagram, acesso ao portal oficial Livro de Reclamações, preferências de cookies e crédito Logins.pt. O link do Livro de Reclamações abre o portal geral; não afirma registo confirmado da entidade.

Aviso de cookies da aplicação: apenas necessários para autenticação, sem analítica/publicidade adicionada. Confirmação local por 180 dias, reabertura no rodapé, diálogo nativo acessível; não introduz rastreadores nem confunde esta confirmação com a autorização de fotografias do formulário. Cookies da plataforma Sites são geridos por essa plataforma.

## Novidades

A rota `/novidades` apresenta as publicações Instagram fornecidas pela Geometral (`Daq2DozuRsA`, `DakfvofO9eh` e `DdG7-j0Aw21`), com ligação no menu e rodapé partilhados. O conteúdo externo carrega automaticamente ao abrir Novidades. O script oficial do Instagram é partilhado pelas três publicações; as thumbnails aparecem enquanto carrega. Existe sempre um link direto, mesmo se o Instagram bloquear o embed. Não há sincronização automática do perfil: novas publicações devem ser adicionadas no código. Não foram copiadas imagens nem inventadas legendas ou datas.

A identidade usa a logomarca completa fornecida pelo proprietário em `public/images/brand/geometral-logo.png`, com canal alfa transparente. O componente Brand partilha a mesma imagem entre o cabeçalho, rodapé e área da equipa/pedidos. No rodapé escuro, uma superfície clara mantém o contraste do azul original.

## Navegação mobile

O cabeçalho usa um disclosure HTML nativo (`details`/`summary`) até 1000 px, utilizável antes da hidratação. Links do cabeçalho e rodapé são âncoras HTML para preservar fragmentos entre páginas sem depender do router Vinext. Escape fecha e devolve foco ao summary; selecionar um destino fecha o menu. O painel tem scroll próprio para ecrãs baixos e fica acima do aviso de cookies. Build/lint validados; teste interativo indisponível por erro do runtime de navegador (`failed to write kernel assets`).
