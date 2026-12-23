import { z } from 'zod';
import { problemaNaSenha } from '../../lib/senha';

const EMAIL_ERRADO = 'Escreva o e-mail inteiro, como ana@exemplo.com.';
export const EMAIL = z.string().trim().toLowerCase().max(254, EMAIL_ERRADO).pipe(z.email(EMAIL_ERRADO));
export const SENHA = z.string().max(200, 'Use até 200 letras.');

export const PESSOA_NOVA = z
  .object({ nome: z.string().trim().min(1, 'Escreva o nome.').max(60, 'Use até 60 letras.'), email: EMAIL, senha: SENHA })
  .superRefine((pessoa, contexto) => {
    const message = problemaNaSenha(pessoa.senha, pessoa);
    if (message) contexto.addIssue({ code: 'custom', path: ['senha'], message });
  });
