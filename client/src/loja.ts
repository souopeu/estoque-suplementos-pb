import exemplo from './folha/logo.svg';

/** A logo fica fora do repositório, que é público: ponha a da loja em `loja/logo.webp` (ou .svg, ou .png). */
const [logo = exemplo] = Object.values(import.meta.glob<string>('../../loja/logo.*', { eager: true, query: '?url', import: 'default' }));

export const LOJA = { nome: 'Suplementos Naturais PB', logo };
