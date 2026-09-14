# Geometral — instruções do projeto

## Produto e stack
Site português de pintura, simulador, pedidos privados e painel de novidades. Next.js, React, TypeScript, Node 22, npm/package-lock.json. Neon PostgreSQL e Blob privado. Este checkout é a migração Vercel; não publicar através do Sites nem reutilizar o manifesto do projeto original.

## Comandos
npm ci; npm run lint; npm run typecheck; npm test; npm run build. Integração: tests/vercel.integration.mjs apenas na branch Neon migration-validation, localhost:3100 e Blob Preview. Migrações: drizzle-postgres/ via scripts/migrate.mjs, ligação direta.

## Segurança
Autorização no servidor em todas as APIs privadas. Sem demo ou credenciais padrão. Nunca publicar chaves, cookies, .env ou dados pessoais. Primeiro administrador exige GEOMETRAL_SETUP_TOKEN privado e configuração única. Novidades em texto simples e destinos enumerados. Fotografias privadas; limitar e descodificar uploads. Produção nunca recebe fixtures.

## Git e publicação
main é produção; GitHub danilorcsilva/geometral-vercel, projeto Vercel geometral-vercel. Testar antes de push. Criar commit lógico com apenas alterações da tarefa. Domínio geometral.pt permanece intocado. Segredos via ambiente. Novas alterações externas exigem autorização do utilizador no escopo da tarefa.

## Conclusão
Build e verificações relevantes aprovados, diff revisto, commit local, integração Git/Vercel e URL de produção realmente verificadas quando publicação autorizada. Testar menus 390/768/1000/1440px, autenticação, pedidos, imagens e rascunhos/publicação. Documentar limites sem confundir health com validação completa.
