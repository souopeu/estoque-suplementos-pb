# Estoque Suplementos Naturais PB

Sistema web de estoque, venda e caixa de uma loja só. Servidor em `server/` (Express 4, Prisma 5.22, PostgreSQL 17), telas em `client/` (React 18, Vite 8), Node 24. Código, commits e conversa em português.

## Este repositório é público

Nunca entra aqui: preço, custo, quantidade, foto ou planilha da loja; nome, e-mail ou senha de alguém; chave ou endereço de banco da nuvem. Os exemplos dos testes são inventados. Antes de cada commit, leia `git diff --staged`.

`docs/` fica fora do git e só existe no computador de quem mantém. Comece por lá: `00-ficha.md` diz em que fase o projeto está, `04-plano.md` traz a próxima tarefa e o que ela precisa cumprir, `03-arquitetura.md` explica o porquê e `decisoes.md` guarda o que já foi decidido.

## Comandos

| Para | Comando |
|---|---|
| Ligar (<http://localhost:5180>; peças das telas em `/pecas.html`) | `npm run dev` |
| Testar tudo, com 80% de cobertura | `npm test` |
| Testar um arquivo (`server/tests/banco.test.ts` ou `client/tests/pecas.test.ts`) | `npm test -- banco` ou `npm test -- pecas` |
| Lint e tipos | `npm run lint` e `npm run tipos` |
| Montar as telas | `npm run build` |

Os testes precisam do Docker ligado, porque sobem um PostgreSQL na porta 5436, só para este computador, e do Google Chrome instalado, onde abrem as telas. Os de um arquivo de `client/tests/` não usam o Docker.

**Publicar:** `git push`. O GitHub repete tudo e reprova se algo falhar (`.github/workflows/conferir.yml`). A publicação na nuvem ainda não existe.

## Uma tarefa está pronta quando

1. o teste foi escrito antes, falhou e agora passa;
2. testes, lint e tipos passam;
3. a tela, se houver, foi vista em 1366 e 390 px e funciona só com o teclado;
4. o commit está feito (`feat|fix|refactor|docs|test|chore: ...`), sem segredo nem dado da loja.

## Regras de estoque e dinheiro

- O saldo de um produto é a soma dos lotes. Não existe outro lugar com saldo.
- Movimento, pagamento, gaveta e histórico de preço só aceitam inclusão. Para corrigir, grave outro lançamento.
- Toda gravação é uma transação só, com a chave que a tela criou (`Gravacao`). Repetir o envio não grava de novo.
- O servidor refaz a conta com o preço do banco. O valor que a tela manda serve só para comparar.
- Dinheiro é `Decimal` no banco e centavos inteiros na conta. Nunca some reais com vírgula.
- O dia é o da Paraíba (`America/Fortaleza`). A validade é data, sem hora.

## Telas

`DESIGN.md` é o manual de estilo: cores, letras, espaços, peças e palavras. Toda tela segue o que está lá.

- Os valores do manual ficam em `client/src/estilo/tokens.css`. Na tela, use sempre o nome: `var(--cor-principal)`, `font: var(--letra-texto)`.
- `npm test -- tokens` compara os dois e reprova cor, tamanho ou tempo escrito direto na tela.
- Se faltar um valor, pergunte ao dono em vez de inventar.
- As peças ficam em `client/src/pecas/`, cada uma com o `.css` ao lado, sem Tailwind nem biblioteca de peças. Antes de criar uma, veja em `/pecas.html` se ela já existe. Peça nova entra nessa página com todos os estados.
- Teste de tela usa `client/tests/navegador.ts`: `abrir` reprova se o navegador der erro ou aviso, `defeitosEmTodaLargura` acha o que corta, encosta, parte a palavra, fica pequeno ou apagado de 360 a 1920 px, e `percorrerComTab` confere o teclado. O modelo é `pecas.test.ts`.

## Servidor

- Cada módulo é uma pasta em `server/src/modules/` com um `routes.ts`, ligada em `app.ts`. O modelo é `modules/saude`.
- Rota assíncrona vai dentro de `asyncHandler`; o que chega passa por `validar` (zod); erro que a pessoa vai ler é `HttpError`.
- Consulta escrita à mão só com `` $queryRaw`...` ``. As versões `Unsafe` são barradas pelo lint, menos nos testes.
- Partes da base podem ser reaproveitadas do 1º commit: `git show 5ec0292:server/src/modules/auth/routes.ts`.

## Mudar o banco

O sistema entra no banco como `app`, que não cria tabela nem apaga lançamento. Quem muda a estrutura é o dono do banco, pelas migrações.

1. Mude `server/prisma/schema.prisma`.
2. Crie a migração, que compara com o banco `modelo` do último `npm test`:

   ```bash
   cd server && m=prisma/migrations/$(date +%Y%m%d%H%M%S)_nome && mkdir $m && npx prisma migrate diff --script --from-url postgresql://dono@127.0.0.1:5436/modelo --to-schema-datamodel prisma/schema.prisma > $m/migration.sql
   ```

3. Tabela nova precisa de `GRANT` para `app` na mesma migração. Limites (`CHECK`) e "só inclui" também vão nela: veja `20261222000100_travas_e_permissoes`.
4. Rode `npx prisma generate` e `npm test`.

Migração publicada não se edita. E ela precisa funcionar também com a versão anterior do sistema, para dar para voltar atrás.
