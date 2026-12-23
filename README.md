# Estoque Suplementos Naturais PB

Sistema web de estoque, venda no balcão e caixa para uma loja física de suplementos. Abre no navegador do Windows 10, do Mac e do celular, com um estoque só para todos os aparelhos.

**Em construção.** Hoje dá para entrar com e-mail e senha e cuidar da equipe, no computador e no celular. O banco tem as 12 tabelas com as travas prontas, e tudo é conferido por testes. As telas de estoque, venda e caixa vêm agora.

## Ligar

Precisa do [Node 24](https://nodejs.org) e do [Docker](https://www.docker.com/products/docker-desktop/).

```bash
npm install
npm run dev
```

Na primeira vez, crie quem vai entrar, em outro terminal. O comando pergunta o nome, o e-mail e a senha:

```bash
npm run acesso
```

Depois, abra <http://localhost:5180> no Chrome ou no Edge, ou <http://localhost:5180/pecas.html> para ver as peças. A logo da loja fica fora daqui: ponha a sua em `loja/logo.webp`, ou aparece uma de exemplo.

Para rodar os testes, com o Google Chrome instalado: `npm test`.

## Como é feito

| Parte | Com o quê |
|---|---|
| Servidor | Node 24, Express 4, TypeScript |
| Banco | PostgreSQL 17, Prisma 5 |
| Telas | React 18, Vite 8 |

As regras que nunca podem falhar ficam no próprio banco: o estoque é a soma dos lotes e não fica negativo, há um caixa aberto por vez, e venda, pagamento e movimento de estoque não se apagam.

Só entra quem é da equipe. A senha é guardada embaralhada (scrypt), a sessão vale 12 horas num cookie que o código da página não lê, e 10 erros seguidos travam a entrada por 10 minutos.

## Licença

O projeto partiu do [Sistema Mercado](https://github.com/marco3079/sistema-mercado), versão `63e9809`, que é livre pela [licença MIT](licencas/sistema-mercado.txt). O primeiro commit é essa versão, sem mudança.

Os títulos e preços usam a letra [Montserrat](https://github.com/JulietaUla/Montserrat), livre pela [licença OFL](licencas/montserrat.txt).

O que foi escrito depois não tem licença aberta: pode ser lido aqui, mas não copiado, vendido nem usado em outro sistema sem autorização.
