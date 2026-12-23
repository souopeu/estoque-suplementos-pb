import { type ComponentProps, useId, useLayoutEffect, useRef } from 'react';
import { Formulario } from './formulario';
import './janela.css';

type Props = Pick<ComponentProps<typeof Formulario>, 'aoGravar' | 'gravando' | 'erro' | 'children'> & {
  titulo: string;
  /** Esc e "Desistir". Quem abriu tira a janela da tela. */
  aoFechar: () => void;
};

/** Só para cadastrar o que ainda não tem lugar na tela. Existe enquanto está aberta. */
export function Janela({ titulo, children, ...formulario }: Props) {
  const janela = useRef<HTMLDialogElement>(null);
  const idDoTitulo = useId();

  useLayoutEffect(() => {
    const aberta = janela.current!;
    aberta.showModal();
    return () => aberta.close(); // devolve o foco para o botão que abriu
  }, []);

  return (
    <dialog ref={janela} className="janela" aria-labelledby={idDoTitulo} onClose={formulario.aoFechar}>
      <Formulario {...formulario}>
        <h2 id={idDoTitulo}>{titulo}</h2>
        {children}
      </Formulario>
    </dialog>
  );
}
