import { type ReactNode, useEffect, useId, useLayoutEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { Botao } from './botao';
import './janela.css';

type Props = {
  titulo: string;
  /** Esc e "Desistir". Quem abriu tira a janela da tela. */
  aoFechar: () => void;
  aoGravar: () => void;
  gravando: boolean;
  children: ReactNode;
};

/** Só para cadastrar o que ainda não tem lugar na tela. Existe enquanto está aberta. */
export function Janela({ titulo, aoFechar, aoGravar, gravando, children }: Props) {
  const janela = useRef<HTMLDialogElement>(null);
  const idDoTitulo = useId();

  useLayoutEffect(() => {
    const aberta = janela.current!;
    aberta.showModal();
    return () => aberta.close(); // devolve o foco para o botão que abriu
  }, []);

  const irParaOErro = () => janela.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  // O erro que vem do servidor chega quando para de gravar.
  useEffect(irParaOErro, [gravando]);

  return (
    <dialog ref={janela} className="janela" aria-labelledby={idDoTitulo} onClose={aoFechar}>
      <form
        noValidate
        onSubmit={(envio) => {
          envio.preventDefault();
          flushSync(aoGravar);
          irParaOErro();
        }}
      >
        <h2 id={idDoTitulo}>{titulo}</h2>
        {children}
        <div className="botoes">
          <Botao type="submit" gravando={gravando}>
            Gravar
          </Botao>
          <Botao tipo="contorno" onClick={aoFechar}>
            Desistir
          </Botao>
        </div>
      </form>
    </dialog>
  );
}
