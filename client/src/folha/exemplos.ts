import pote from './pote.svg';

/* Tudo aqui é inventado. */

export type Exemplo = {
  nome: string;
  detalhe?: string;
  marca: string;
  imagem?: string;
  cor?: string;
  /** Do lote que vence primeiro. */
  doLote: number;
  /** O vencido não conta. */
  naLoja: number;
  validade: string;
  tom: '' | 'atencao' | 'perigo';
  custo: string;
  preco: string;
};

export const PRODUTOS: Exemplo[] = [
  { nome: 'Creatina Monohidratada', marca: 'Marca Um', imagem: pote, cor: 'var(--cor-destaque)', doLote: 10, naLoja: 10, validade: 'vence 06/2028', tom: '', custo: 'R$ 41,00', preco: 'R$ 79,90' },
  {
    nome: 'Colágeno Hidrolisado',
    detalhe: '+ Vitamina C + Ácido Hialurônico',
    marca: 'Marca Dois',
    imagem: pote,
    cor: 'var(--cor-perigo-borda)',
    doLote: 3,
    naLoja: 3,
    validade: 'vence 02/2027',
    tom: 'atencao',
    custo: 'R$ 1.052,30',
    preco: 'R$ 1.188,47',
  },
  { nome: 'Ômega 3', marca: 'Marca Um, sem foto', doLote: 2, naLoja: 0, validade: 'venceu 04/2026', tom: 'perigo', custo: 'R$ 30,00', preco: 'R$ 59,90' },
];

export const DIAS = [
  { dia: '22/12', quem: 'Ana', total: 'R$ 1.188,47', gaveta: 'confere', tom: '' },
  { dia: '21/12', quem: 'Ninguém', total: 'R$ 434,40', gaveta: 'não conferido', tom: 'atencao' },
];

export const FILTROS = [{ texto: 'Todos', quantos: 84 }, { texto: 'Estoque baixo', quantos: 4 }, { texto: 'Sem preço', quantos: 2 }, { texto: 'Vencidos', quantos: 1 }] as const;

export const ABAS = [
  { texto: 'Produtos', href: '/estoque' },
  { texto: 'Validade', href: '/estoque/validade' },
  { texto: 'Lançamentos', href: '/estoque/lancamentos' },
  { texto: 'Contagem', href: '/estoque/contagem' },
];

export const MOTIVOS = ['Venceu', 'Quebrou ou estragou', 'Sumiu', 'Uso próprio', 'Brinde'];
