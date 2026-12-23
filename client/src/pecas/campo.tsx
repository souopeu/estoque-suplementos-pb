import { type InputHTMLAttributes, type SelectHTMLAttributes, useId } from 'react';
import './campo.css';

type Comum = {
  rotulo: string;
  /** Diz como consertar, com exemplo: "Escreva assim: 06/2028." */
  erro?: string;
};

type PropsCampo = InputHTMLAttributes<HTMLInputElement> &
  Comum & {
    /** O número que decide a tela, como o valor recebido. */
    forte?: boolean;
    /** O rótulo vai para dentro do campo, e o leitor de tela continua lendo o nome dele. */
    busca?: boolean;
  };

export function Campo({ rotulo, erro, forte, busca, ...resto }: PropsCampo) {
  const id = useId();
  return (
    <div className={`campo${forte ? ' forte' : ''}${busca ? ' busca' : ''}`}>
      <label htmlFor={id} className={busca ? 'so-leitor' : undefined}>
        {rotulo}
      </label>
      <input autoComplete="off" placeholder={busca ? rotulo : undefined} {...resto} {...ligar(id, erro)} />
      <Erro id={id} erro={erro} />
    </div>
  );
}

/** Escolher um de uma lista. As opções são `<option>`. */
export function Escolha({ rotulo, erro, ...resto }: SelectHTMLAttributes<HTMLSelectElement> & Comum) {
  const id = useId();
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <select {...resto} {...ligar(id, erro)} />
      <Erro id={id} erro={erro} />
    </div>
  );
}

const idDoErro = (id: string) => `${id}-erro`;
const ligar = (id: string, erro?: string) => ({ id, 'aria-invalid': erro ? true : undefined, 'aria-describedby': erro && idDoErro(id) });

function Erro({ id, erro }: { id: string; erro?: string }) {
  return erro ? <p id={idDoErro(id)}>{erro}</p> : null;
}
