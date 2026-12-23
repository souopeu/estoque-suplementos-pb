---
version: alpha
name: Estoque Suplementos Naturais PB
description: Sistema de estoque, venda e caixa que a equipe usa no balcão e na prateleira da loja.
colors:
  principal: "#1B4D2F"
  principal-forte: "#143D25"
  principal-suave: "#DCEBDD"
  menu: "#143D25"
  menu-passar: "#1F5233"
  menu-texto: "#D5E5D9"
  destaque: "#8CCB55"
  sobre-destaque: "#12301D"
  madeira: "#A9794B"
  fundo: "#F2F5F0"
  papel: "#FFFFFF"
  passar: "#F8FAF7"
  cobertura: "#1F2A2499"
  texto: "#1F2A24"
  texto-fraco: "#5A655E"
  desligado: "#6E7C72"
  linha: "#D5DDD6"
  borda: "#7C8C81"
  atencao: "#6F4A00"
  atencao-fundo: "#FFF4C2"
  perigo: "#9E261B"
  perigo-fundo: "#FBE7E3"
  perigo-borda: "#D9A29A"
typography:
  valor: { fontFamily: Montserrat, fontSize: 48px, fontWeight: 700, lineHeight: 1, letterSpacing: -0.02em }
  titulo-tela: { fontFamily: Montserrat, fontSize: 28px, fontWeight: 700, lineHeight: 1.15, letterSpacing: -0.01em }
  total: { fontFamily: Montserrat, fontSize: 28px, fontWeight: 700, lineHeight: 1 }
  titulo-bloco: { fontFamily: Montserrat, fontSize: 18px, fontWeight: 700, lineHeight: 1.45, letterSpacing: -0.01em }
  titulo-grupo: { fontFamily: Montserrat, fontSize: 16px, fontWeight: 700, lineHeight: 1.45, letterSpacing: -0.01em }
  preco: { fontFamily: Montserrat, fontSize: 18px, fontWeight: 700, lineHeight: 1.45 }
  busca: { fontFamily: system-ui, fontSize: 20px, fontWeight: 500, lineHeight: 1.45 }
  campo-forte: { fontFamily: system-ui, fontSize: 20px, fontWeight: 700, lineHeight: 1.45 }
  campo: { fontFamily: system-ui, fontSize: 18px, fontWeight: 400, lineHeight: 1.45 }
  nome-produto: { fontFamily: system-ui, fontSize: 18px, fontWeight: 700, lineHeight: 1.2 }
  botao-grande: { fontFamily: system-ui, fontSize: 18px, fontWeight: 600, lineHeight: 1.45 }
  aba: { fontFamily: system-ui, fontSize: 18px, fontWeight: 600, lineHeight: 1.45 }
  texto: { fontFamily: system-ui, fontSize: 16px, fontWeight: 400, lineHeight: 1.45 }
  texto-forte: { fontFamily: system-ui, fontSize: 16px, fontWeight: 700, lineHeight: 1.45 }
  rotulo: { fontFamily: system-ui, fontSize: 16px, fontWeight: 600, lineHeight: 1.45 }
  detalhe: { fontFamily: system-ui, fontSize: 14px, fontWeight: 400, lineHeight: 1.45 }
  detalhe-forte: { fontFamily: system-ui, fontSize: 14px, fontWeight: 600, lineHeight: 1.45 }
  sm:
    valor: { fontSize: 40px }
    titulo-tela: { fontSize: 18px }
    total: { fontSize: 24px }
    titulo-bloco: { fontSize: 16px }
    titulo-grupo: { fontSize: 14px }
    preco: { fontSize: 16px }
    busca: { fontSize: 18px }
    campo-forte: { fontSize: 18px }
    campo: { fontSize: 16px }
    nome-produto: { fontSize: 16px }
    botao-grande: { fontSize: 16px }
    aba: { fontSize: 14px }
    texto: { fontSize: 14px }
    texto-forte: { fontSize: 14px }
    rotulo: { fontSize: 14px }
    detalhe: { fontSize: 13px }
    detalhe-forte: { fontSize: 13px }
rounded:
  p: 8px
  m: 12px
  g: 16px
  gg: 24px
  botao: 32px
  cheio: 999px
spacing:
  e1: 4px
  e2: 8px
  e3: 12px
  e4: 16px
  e5: 24px
  margem-tela: 24px
  margem-bloco: 24px
  alvo-minimo: 24px
  alvo: 44px
  controle-baixo: 40px
  controle: 48px
  controle-grande: 56px
  controle-maior: 64px
  botao-minimo: 104px
  traco: 1px
  traco-forte: 2px
  traco-foco: 3px
  menu-lateral: 204px
  coluna-venda: 372px
  coluna-ficha: 348px
  coluna-resumo: 300px
  coluna-estreita: 520px
  quebra-celular: 1020px
  quebra-colunas: 1180px
  quebra-tabela: 1360px
  sm:
    margem-tela: 16px
    margem-bloco: 16px
    controle-maior: 56px
    botao-minimo: 80px
  md:
    coluna-venda: 320px
motion:
  troca-de-estado: { duration: 100ms, delay: 0ms, timingFunction: ease-in-out }
components:
  botao-principal:
    backgroundColor: "{colors.principal}"
    textColor: "{colors.papel}"
    typography: "{typography.rotulo}"
    rounded: "{rounded.botao}"
    padding: "{spacing.e4}"
    height: "{spacing.controle}"
    width: "{spacing.botao-minimo}"
  botao-principal-passar:
    backgroundColor: "{colors.principal-forte}"
  botao-contorno:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.principal}"
  botao-risco:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.perigo}"
  botao-perigo:
    backgroundColor: "{colors.perigo}"
    textColor: "{colors.papel}"
  botao-desligado:
    backgroundColor: "{colors.linha}"
    textColor: "{colors.desligado}"
  botao-grande:
    typography: "{typography.botao-grande}"
    height: "{spacing.controle-grande}"
  link:
    textColor: "{colors.principal}"
    typography: "{typography.rotulo}"
    height: "{spacing.alvo-minimo}"
  campo:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.texto}"
    typography: "{typography.campo}"
    rounded: "{rounded.g}"
    padding: "{spacing.e4}"
    height: "{spacing.controle}"
  campo-dica:
    textColor: "{colors.texto-fraco}"
  campo-forte:
    typography: "{typography.campo-forte}"
    height: "{spacing.controle-grande}"
  campo-busca:
    typography: "{typography.busca}"
    padding: "{spacing.e5}"
    height: "{spacing.controle-maior}"
  bloco:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.texto}"
    typography: "{typography.texto}"
    rounded: "{rounded.gg}"
    padding: "{spacing.margem-bloco}"
  cartao-produto:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.texto}"
    rounded: "{rounded.g}"
    padding: "{spacing.e3}"
  foto-cartao:
    rounded: "{rounded.m}"
    width: 56px
    height: 64px
  foto-cartao-celular:
    width: 48px
    height: 56px
  foto-linha:
    rounded: "{rounded.m}"
    width: 40px
    height: 48px
  foto-ficha:
    rounded: "{rounded.g}"
    height: 150px
  passo:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.texto}"
    rounded: "{rounded.cheio}"
  passo-botao:
    textColor: "{colors.principal}"
    size: "{spacing.alvo}"
  passo-botao-passar:
    backgroundColor: "{colors.principal-suave}"
  pagamento:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.texto}"
    typography: "{typography.rotulo}"
    rounded: "{rounded.g}"
    height: "{spacing.controle-maior}"
  pagamento-escolhido:
    backgroundColor: "{colors.principal-suave}"
    textColor: "{colors.principal}"
  filtro:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.texto}"
    typography: "{typography.rotulo}"
    rounded: "{rounded.gg}"
    padding: "{spacing.e4}"
    height: "{spacing.controle-baixo}"
  filtro-celular:
    padding: "{spacing.e3}"
  filtro-escolhido:
    backgroundColor: "{colors.principal}"
    textColor: "{colors.papel}"
  aba:
    textColor: "{colors.texto-fraco}"
    typography: "{typography.aba}"
    padding: "{spacing.e4}"
    height: "{spacing.controle}"
  aba-celular:
    padding: "{spacing.e1}"
  aba-escolhida:
    textColor: "{colors.principal}"
  etiqueta:
    backgroundColor: "{colors.principal-suave}"
    textColor: "{colors.principal}"
    typography: "{typography.detalhe-forte}"
    rounded: "{rounded.p}"
    padding: "{spacing.e2}"
  etiqueta-atencao:
    backgroundColor: "{colors.atencao-fundo}"
    textColor: "{colors.atencao}"
  etiqueta-perigo:
    backgroundColor: "{colors.perigo-fundo}"
    textColor: "{colors.perigo}"
  aviso:
    backgroundColor: "{colors.principal-suave}"
    textColor: "{colors.texto}"
    typography: "{typography.texto}"
    rounded: "{rounded.g}"
    padding: "{spacing.e4}"
  aviso-atencao:
    backgroundColor: "{colors.atencao-fundo}"
    textColor: "{colors.atencao}"
  aviso-perigo:
    backgroundColor: "{colors.perigo-fundo}"
    textColor: "{colors.perigo}"
  tabela-linha:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.texto}"
    typography: "{typography.texto}"
    padding: "{spacing.e3}"
    height: "{spacing.controle-grande}"
  tabela-linha-passar:
    backgroundColor: "{colors.passar}"
  tabela-linha-escolhida:
    backgroundColor: "{colors.principal-suave}"
  tabela-titulo:
    textColor: "{colors.texto-fraco}"
    typography: "{typography.detalhe-forte}"
  tabela-grupo:
    backgroundColor: "{colors.passar}"
    textColor: "{colors.texto-fraco}"
    typography: "{typography.titulo-grupo}"
  carregando:
    backgroundColor: "{colors.linha}"
    rounded: "{rounded.p}"
    height: "{spacing.e4}"
  andamento:
    backgroundColor: "{colors.linha}"
    rounded: "{rounded.cheio}"
    height: "{spacing.e2}"
  andamento-feito:
    backgroundColor: "{colors.principal}"
  menu-item:
    backgroundColor: "{colors.menu}"
    textColor: "{colors.menu-texto}"
    typography: "{typography.rotulo}"
    rounded: "{rounded.g}"
    padding: "{spacing.e4}"
    height: "{spacing.controle}"
  menu-item-passar:
    backgroundColor: "{colors.menu-passar}"
  menu-item-atual:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.principal}"
  barra-item:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.texto-fraco}"
    typography: "{typography.detalhe-forte}"
    height: "{spacing.controle-grande}"
  barra-item-atual:
    textColor: "{colors.principal}"
  contador:
    backgroundColor: "{colors.destaque}"
    textColor: "{colors.sobre-destaque}"
    typography: "{typography.detalhe-forte}"
    rounded: "{rounded.cheio}"
    padding: "{spacing.e1}"
    height: "{spacing.e5}"
    width: "{spacing.e5}"
  recado:
    backgroundColor: "{colors.texto}"
    textColor: "{colors.papel}"
    typography: "{typography.texto}"
    rounded: "{rounded.g}"
    padding: "{spacing.e4}"
  faixa-sem-internet:
    backgroundColor: "{colors.perigo}"
    textColor: "{colors.papel}"
    typography: "{typography.rotulo}"
    padding: "{spacing.e4}"
  janela:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.texto}"
    typography: "{typography.texto}"
    rounded: "{rounded.gg}"
    padding: "{spacing.margem-bloco}"
---

# Manual de estilo

## Visão geral

Ferramenta de trabalho para usar em pé: no balcão, num computador; na prateleira, com o celular numa mão só. Quem usa não teve treinamento. Quando este manual não resolver uma dúvida, vale o caminho com menos toques na venda.

As medidas e o comportamento das peças seguem o Mística, da Telefónica. As cores são as da loja: a parede verde, a prateleira de madeira e os verdes da logo.

## Cores

- O nome diz o papel, não a cor, para outra loja trocar só os valores. No código, cor aparece sempre pelo nome.
- `principal` marca o que dá para fazer e o que está escolhido. Cada bloco tem no máximo um botão cheio; os outros usam contorno.
- `menu` cobre o menu e a tela Entrar. `destaque` aparece só no número de coisas para resolver e no contorno de foco dentro do menu.
- `madeira` é a prateleira: faixa de `e2` embaixo das divisões de validade do Início e do bloco da tela Entrar.
- `atencao` é para o que dá para resolver: vence em até 90 dias, sem preço, quantidade que falta, gaveta que não bate antes de fechar e dia não conferido. `perigo` é para vencido, dar baixa, cancelar, dia fechado com falta e sem internet. Os dois vêm sempre com a palavra.
- A cor do rótulo do produto fica só no fundo da foto dele.
- `linha` divide e contorna bloco, cartão, filtro, pagamento e passo. Campo e botão de contorno usam `borda`, que tem contraste de 3 ou mais. Todo texto tem 4,5 ou mais, menos o do botão desligado.

## Letras

- Montserrat é para título, preço e total. O resto usa a letra do próprio aparelho.
- `valor` é o número que se lê de longe: quanto receber e o troco da venda gravada. `total` é a soma de um bloco e o troco que aparece enquanto a pessoa digita. `preco` acompanha cada produto na venda e nas listas do celular.
- `titulo-tela` aparece uma vez por tela, `titulo-bloco` no alto de cada bloco e `titulo-grupo` nas divisões dentro dele.
- `nome-produto` é o nome no cartão da venda. Em tabela e lista, nome e valor usam `texto-forte`.
- O grupo `sm` traz as medidas de uma tela de 360 px. Até 1440 px, letra e margem crescem aos poucos, do valor dele ao do computador. O que não aparece nele não muda.
- Os algarismos têm todos a mesma largura, para as colunas de valores alinharem.
- No celular, nenhum campo usa letra menor que `campo`: abaixo de 16 px o iPhone aproxima a tela sozinho.
- Nada fica menor que `detalhe`.
- Nome de produto quebra a linha e nunca termina em reticências. Preço, quantidade, "nº 14" e texto de botão não quebram.

## Espaço e disposição

- `e2` separa peças iguais em sequência; `e3`, as partes de um bloco; `e4`, um bloco do outro (`e3` no celular); `e5`, as colunas.
- `margem-tela` contorna a tela inteira.
- No computador, o menu (`menu-lateral`) fica à esquerda, a lista no meio e o bloco da ação à direita, sem trocar de tela: `coluna-venda`, `coluna-ficha` ou `coluna-resumo`.
- Até `quebra-colunas` de largura, a coluna da direita desce para baixo da lista. A da venda continua ao lado, com a medida do grupo `md`.
- De `quebra-colunas` a `quebra-tabela`, a lista do Estoque esconde Custo e Lucro, para a ficha caber ao lado. O custo continua na ficha.
- Até `quebra-celular`, uma coluna só e uma barra embaixo com Início, Vender, Estoque, Caixa e Mais. Lista e detalhe se alternam no mesmo lugar, com "Voltar para a lista".
- No celular, o botão principal da venda e da contagem fica preso embaixo, sempre à vista, e nunca cobre o campo que a pessoa está preenchendo. Enquanto ela escolhe os produtos, o total e "Receber" dividem uma linha.
- No celular, a tabela vira lista: nome à esquerda; à direita, o valor principal em cima e o segundo embaixo, com a unidade em palavra ("10 na loja"). A lista tem a mesma forma: a validade em cima e a quantidade embaixo.
- Filtros quebram a linha. Só as marcas da contagem rolam de lado, com a escolhida inteira à vista. As abas cabem sem rolar.
- Botão, campo e passo têm `alvo` ou mais de altura. Nada que se toca tem menos de `alvo-minimo`.
- Toda tela é vista em 1366, 390 e 360 px de largura, e nada pode cortar nem encostar entre 360 e 1920 px, com e sem a barra de rolagem do Windows.

## Profundidade

Não há sombra. O bloco se separa do `fundo` pelo branco do `papel` e por um contorno de `traco` em `linha`. O que fica preso embaixo da tela apaga o que passa atrás com uma margem da cor do bloco.

## Cantos

- Quanto maior a peça, mais redondo o canto: `p` na etiqueta, `m` na foto pequena, `g` no campo, no cartão e no aviso, `gg` no bloco e na janela. `botao` é só dos botões.
- O que encosta na beira de um bloco é cortado pelo canto dele, inclusive a linha escolhida.

## Movimento

- Só a cor de fundo e a do contorno mudam aos poucos, com `troca-de-estado`, quando a pessoa passa o mouse, toca ou escolhe.
- Nenhuma animação faz a venda esperar.
- Se o aparelho pede menos movimento, a troca é imediata.

## Palavras

- Frase curta, com as palavras da loja, sem exclamação. Maiúscula só no começo e em nome próprio.
- Botão diz o que acontece: "Concluir venda", "Dar baixa", "Pôr preço".
- "Gravar" guarda. "Desistir" fecha sem guardar. "Voltar" vai para o passo anterior. "Cancelar" é só para venda já gravada.
- Use "gaveta" para o dinheiro vivo, "retirar" e "colocar dinheiro", "baixa" para o que sai sem venda, "vence antes" e "vence primeiro" para o lote que sai antes, "na loja" para o que dá para vender e "desligar" para quem saiu da equipe.
- A mensagem diz o que aconteceu, com nome ou número: "Entraram 12. O custo médio agora é R$ 34,00."
- O erro diz como consertar, com exemplo: "Escreva assim: 06/2028."
- Dinheiro é "R$ 1.188,47"; validade, "06/2028"; dia, "22/12"; hora, "08:02". Quantidade é "3 unidades" na frase e "3 un." na lista.

## Peças

Altura e largura são mínimas: a peça cresce com o texto. Só nas fotos (`foto-cartao`, `foto-linha` e `foto-ficha`) são exatas, com o produto inteiro apoiado embaixo. Em peça com altura marcada, `padding` é a margem dos lados; nas outras, é a margem em volta. Todo botão parte de `botao-principal`; nas demais peças, o nome mais comprido parte do mais curto, como `campo-forte` de `campo`, e muda só o que está escrito nele. O final `-passar` vale com o mouse em cima, e `-celular`, no celular.

- **Botão:** o contorno tem `traco`, em `borda` no botão de contorno e em `perigo-borda` no de risco; ao passar o mouse, fica da cor do texto. Botão grande ocupa a largura do bloco, e cada tela tem um só. Enquanto grava, o botão mantém o tamanho e a cor, mostra "Gravando…" e não aceita outro toque.
- **Foco do teclado:** contorno de `traco-foco` em `principal`, afastado `traco-forte` da peça. Dentro do menu, em `destaque`.
- **Campo:** o rótulo fica em cima, sempre à vista; só a busca troca o rótulo pela dica dentro do campo, e o leitor de tela continua lendo o nome dela. Contorno de `traco` em `borda`; em foco, `traco-forte` em `principal`. Com erro, contorno em `perigo` e a frase logo embaixo, também em `perigo`.
- **Busca da venda:** no computador o cursor já começa nela e volta depois de cada produto. As setas escolhem, Enter põe na venda, Enter com a busca vazia vai para Receber e Esc volta. No celular o teclado só abre quando a pessoa toca no campo.
- **Cartão de produto:** foto, nome, marca com conteúdo e número, quantidade e preço. No celular, a quantidade fica embaixo do preço. O escolhido ganha contorno de `traco-forte` em `principal`, sem mudar o fundo. Vencido, sem preço ou com quantidade que falta, o cartão abre ali mesmo o aviso com o conserto.
- **Passo (− n +):** dois botões redondos com o número no meio; na contagem, o número também se digita.
- **Pagamento:** as quatro formas aparecem de uma vez, em duas linhas no computador e numa só no celular.
- **Filtro:** mostra quantos itens tem ("Estoque baixo 4").
- **Aba:** a escolhida tem uma linha de `traco-forte` embaixo.
- **Etiqueta:** tem `e1` em cima e embaixo. Na validade, `etiqueta-perigo` diz "venceu 04/2026", `etiqueta-atencao` vale até 90 dias e `etiqueta` depois disso.
- **Aviso:** começa com uma frase em negrito que diz o que houve, segue com o que fazer e traz o botão dentro. No celular, o botão fica embaixo do texto e ocupa a largura toda.
- **Tabela:** texto à esquerda e número à direita, com divisória de `traco` em `linha`. A margem da linha vale também em cima e embaixo, e as pontas têm `e4`. O total vem depois de um `traco-forte` em `texto`.
- **Carregando:** faixas no lugar e no formato das linhas que vão chegar, sem piscar.
- **Vazio:** uma frase em `texto-fraco` no meio do espaço diz o que falta ou o que fazer: "Digite o nome do produto e tecle Enter."
- **Recado:** confirma o que já mudou na tela, embaixo e no centro, e some em 5 segundos. O que pede decisão é aviso, não recado.
- **Sem internet:** a faixa ocupa o topo da tela, com `e2` em cima e embaixo, até a internet voltar.
- **Janela:** só para cadastrar o que ainda não tem lugar na tela: produto, pessoa e planilha. Tem até `coluna-estreita` de largura, e `cobertura` apaga o que está atrás. Esc e "Desistir" fecham, e o foco volta para o botão que abriu; tocar fora não fecha, para não perder o que foi digitado. No celular, fica presa embaixo e ocupa a largura toda. Pergunta, correção e confirmação abrem no próprio lugar, sem janela.

## Faça e não faça

- Faça tudo funcionar só com o teclado.
- Faça o conserto aparecer onde o problema aparece.
- Não use azul, degradê nem sombra em bloco.
- Não use emoji nem ícone sem palavra.
- Não use a cor do rótulo como aviso, nem aviso só com cor.
- Não escreva cor, tamanho ou espaço fora dos nomes deste manual.
