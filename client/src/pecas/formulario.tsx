import { type ReactNode, useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { AvisoDeErro } from './aviso';
import { Botao } from './botao';
import './formulario.css';

type Props = {
  aoGravar: () => void;
  gravando: boolean;
  /** O que não é de um campo só, como a falta de internet. */
  erro?: string;
  /** Esc e "Desistir". Sem ele, há um botão só, da largura do bloco. */
  aoFechar?: () => void;
  /** Aberto no próprio lugar, embaixo do que vai mudar: pergunta, correção ou confirmação. */
  embutido?: boolean;
  botao?: string;
  /** O que o botão diz enquanto espera a resposta. */
  esperando?: string;
  children: ReactNode;
};

/** Os campos e o botão. O cursor já abre no primeiro campo e, se algo for recusado, vai para o primeiro com erro. */
export function Formulario({ aoGravar, gravando, erro, aoFechar, embutido, botao = 'Gravar', esperando, children }: Props) {
  const formulario = useRef<HTMLFormElement>(null);
  const irPara = (campo: string) => formulario.current?.querySelector<HTMLElement>(campo)?.focus();
  const irParaOErro = () => irPara('[aria-invalid="true"]');
  useEffect(() => irPara('input'), []);
  // O erro que vem do servidor chega quando para de gravar.
  useEffect(irParaOErro, [gravando]);

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- a tecla vem dos campos de dentro
    <form
      ref={formulario}
      className={`formulario${embutido ? ' embutido' : ''}`}
      noValidate
      onSubmit={(envio) => {
        envio.preventDefault();
        flushSync(aoGravar);
        irParaOErro();
      }}
      // Na janela, quem cuida do Esc é o navegador.
      onKeyDown={embutido ? ({ key }) => key === 'Escape' && aoFechar?.() : undefined}
    >
      {children}
      <AvisoDeErro mensagem={erro} />
      <div className="botoes">
        <Botao type="submit" grande={!aoFechar} gravando={gravando} esperando={esperando}>
          {botao}
        </Botao>
        {aoFechar && (
          <Botao tipo="contorno" onClick={aoFechar}>
            Desistir
          </Botao>
        )}
      </div>
    </form>
  );
}
