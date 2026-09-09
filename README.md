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

## Simulador de cores automático

- A fotografia fica no dispositivo. Não há envio de imagens a APIs nem armazenamento de fotografias no servidor.
- `workers/surface.worker.ts` executa Mask2Former Swin Tiny COCO via ONNX Runtime Web em Web Worker. O modelo público é descarregado de uma revisão fixa do Hugging Face; apenas os ficheiros públicos do modelo são guardados em CacheStorage.
- `lib/surface-model.ts` normaliza a imagem e converte as previsões do modelo em parede (COCO 131) ou teto (118), com limiar de confiança de 0,65. Outros objetos, áreas incertas, revestimentos de madeira, pedra e azulejo não são pintáveis.
- `lib/paint.ts` seleciona a componente ligada à posição clicada. Protege uma margem de 2 píxeis na resolução de análise junto às áreas excluídas. A recoloração usa a máscara, mantém a luminância relativa e não modifica os píxeis fora da seleção.
- `components/paint-simulator.tsx` permite clique/toque ou setas + Enter. A paleta produz uma pré-visualização. O botão de confirmação está imediatamente abaixo das cores; apenas cores confirmadas entram na exportação e pedido de orçamento. Escape/Cancelar descarta a pré-visualização.
- A primeira utilização descarrega cerca de 215 MB (modelo e motor). Exige internet; o processamento é local. Cancelamento e timeout de quatro minutos terminam o worker. Sem deteção válida, não é permitido pintar.
- Fotografias JPG/PNG/WebP até 12 MB e 40 MP, reduzidas para 1600 píxeis no lado maior; análise em 384 × 384. Até 8 superfícies.
- `lib/surface-geometry.ts` limita cada seleção a um quadrilátero. Procura linhas de contraste sustentado numa grelha de 192 × 192, separa planos quando encontra evidência e usa o retângulo envolvente quando não encontra. Os quatro cantos são ajustáveis por arrasto ou controlos acessíveis. A máscara final é sempre a interseção com a deteção semântica: o quadrilátero não preenche objetos ou áreas incertas. Superfícies já confirmadas não são repintadas por outra seleção.
- Limitação: a segmentação e a sugestão dos quatro limites são aproximadas. Sombras ou mobiliário podem gerar linhas falsas e cantos pouco contrastados podem passar despercebidos. Objetos pequenos ou pouco visíveis podem ser confundidos; reveja a máscara e ajuste os cantos antes de confirmar. Isto não é reconstrução 3D nem garante deteção perfeita em todas as fotografias.
- Exportação JPEG com legenda de paredes/teto e cores, sem EXIF original. O WhatsApp abre com texto; a fotografia é anexada manualmente ou partilhada pela Web Share API, com destinatário e envio confirmados pelo cliente.

### Fontes e dependências

- ONNX Runtime Web 1.29.0 (MIT): https://github.com/microsoft/onnxruntime
- Modelo: https://huggingface.co/NyiNyiMyo/mask2former_coco_tiny/tree/9d4710f57cf767145f95f806bb34227b2ee83f5f (conversão identificada como Apache-2.0).
- Modelo de origem/classes: https://huggingface.co/facebook/mask2former-swin-tiny-coco-panoptic
- Mask2Former (MIT): https://github.com/facebookresearch/Mask2Former/blob/main/LICENSE
- Versões e lockfile preservados, com ONNX Runtime Web como nova dependência necessária para inferência no dispositivo. ONNX Runtime Node e Sharp são dependências de desenvolvimento para validação real do modelo.

### Verificações

- `node --experimental-strip-types --test tests/paint.test.mjs tests/surface-geometry.test.mjs`: proteção de objetos interiores, separação parede/teto, rejeição de previsões incertas, recorte entre planos frontais e inclinados, e manutenção dos píxeis exteriores ao quadrilátero.
- `npx.cmd tsc --noEmit` e lint direcionado aos ficheiros alterados.
- `npm.cmd run build`: inclui o worker e WASM no resultado de produção.
- Inferência real em três fotografias de interiores: parede/teto e objetos inspecionados em máscaras locais. Backend WASM validado separadamente numa fotografia, cerca de 21 segundos neste computador incluindo inicialização.
- Câmara, interface interativa e envio real de WhatsApp não foram testados num telemóvel. As verificações de inferência não substituem esses testes.
- As ligações dos ficheiros remotos necessários responderam 200 com CORS permissivo.

### Correção do carregamento em produção

O Vinext reescrevia `import.meta.url` na referência do worker para `file:///ROOT/components/paint-simulator.tsx`, provocando erro síncrono na criação do Worker publicado. A importação Vite `?worker` gera um construtor com URL HTTP relativa à origem. `node --test tests/worker-build.test.mjs`, após o build, verifica o URL real emitido, a ausência do caminho local e a existência do ficheiro no pacote.
