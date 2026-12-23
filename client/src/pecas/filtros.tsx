import './filtros.css';

type Props<T extends string> = {
  /** O que os filtros mudam, para o leitor de tela. */
  nome: string;
  opcoes: readonly { texto: T; quantos?: number }[];
  escolhido: T;
  aoEscolher: (texto: T) => void;
};

export function Filtros<T extends string>({ nome, opcoes, escolhido, aoEscolher }: Props<T>) {
  return (
    <fieldset className="filtros" aria-label={nome}>
      {opcoes.map(({ texto, quantos }) => (
        <button key={texto} type="button" aria-pressed={texto === escolhido} onClick={() => aoEscolher(texto)}>
          {texto} {quantos}
        </button>
      ))}
    </fieldset>
  );
}
