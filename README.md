# Geometral — proposta de website

Website de apresentação em português, com 15 secções, navegação móvel e contacto direto por WhatsApp. Não recolhe dados em servidor. Os links abrem a aplicação WhatsApp e não enviam mensagens automaticamente.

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

Build de produção e TypeScript concluídos. Lint dos ficheiros da aplicação sem erros. O lint global do starter apresenta ocorrências nos componentes Shadcn fornecidos; não foram alterados componentes de terceiros não usados. A instalação reportou 11 avisos de dependências (1 baixo, 2 moderados, 8 altos); não foi aplicada atualização forçada do starter.

## Simulador de cores

- `components/paint-simulator.tsx`: captura via input de câmara ou fotografia local; edição por polígonos e exportação JPEG com legenda de cores.
- `lib/paint.ts`: validação de assinatura JPG/PNG/WebP, validação de contornos, recoloração baseada na luminância original e texto de orçamento.
- Até 12 MB, 40 MP de origem, redimensionamento para 1600 píxeis no lado maior; até 8 paredes e 30 pontos por parede.
- Seleção manual, sem IA ou deteção automática. Contorne paredes deixando móveis, portas e janelas fora da seleção. As cores são aproximadas, não referências de fabricante.
- A imagem fica em memória no navegador; não há upload, armazenamento, telemetria de fotografias ou chamada a serviço de IA. Trocar de fotografia ou recarregar a página elimina a edição. A exportação por canvas não copia metadados EXIF.
- Cada parede tem cor independente, com paleta ou seletor livre. Comparação original/resultado. Navegação de marcação por teclado: setas, Shift, Enter, Backspace e Escape.
- Exportação JPEG pronta antes do gesto de partilha, para respeitar a ativação transitória exigida pela Web Share API. Partilha nativa exige escolha da aplicação e destinatário. Nunca se declara entrega de mensagem.
- Alternativa universal: descarregar JPEG, abrir wa.me/351912714277 com cores/localização no texto e anexar o ficheiro manualmente. Links wa.me não anexam fotografias automaticamente.
- Documentação consultada: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share e https://faq.whatsapp.com/5913398998672934/

Validação desta alteração: `node --experimental-strip-types --test tests/paint.test.mjs` (6 testes), `npx.cmd tsc --noEmit`, `npx.cmd oxlint app/page.tsx components/paint-simulator.tsx lib/paint.ts` e `npm.cmd run build`. Sem teste interativo em navegador, captura real de câmara ou envio real pelo WhatsApp. Verificar esses fluxos num telemóvel compatível antes de disponibilizar ao público. Esta alteração está local e aguarda autorização para atualizar a publicação privada existente.
