import type { ComponentProps } from 'react';
import { Campo } from '../pecas/campo';

/** A senha que uma pessoa cria para outra. Fica à vista, para ditar ou copiar, e o celular não corrige nada nela. */
export const SenhaProvisoria = (campo: ComponentProps<typeof Campo>) => <Campo autoCapitalize="none" autoCorrect="off" spellCheck={false} {...campo} />;
