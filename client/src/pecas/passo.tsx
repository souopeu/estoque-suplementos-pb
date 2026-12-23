import './passo.css';

type Props = {
  /** De que é o número, para o leitor de tela: "Creatina", "Validade 06/2028". */
  nome: string;
  /** `null` é "ainda não contado", diferente de zero. */
  valor: number | null;
  aoMudar: (valor: number | null) => void;
  /** Na contagem, o número também se digita. */
  digita?: boolean;
};

export function Passo({ nome, valor, aoMudar, digita }: Props) {
  return (
    <fieldset className="passo" aria-label={nome}>
      <button type="button" aria-label="Tirar um" disabled={!valor} onClick={() => aoMudar((valor ?? 0) - 1)}>
        −
      </button>
      {digita ? (
        <input
          aria-label={`Quantos: ${nome}`}
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          placeholder="?"
          value={valor ?? ''}
          // Quem toca no 3 e digita 5 quer 5, não 35.
          onFocus={(foco) => foco.target.select()}
          onChange={({ target }) => {
            const algarismos = target.value.replace(/\D/g, '');
            aoMudar(algarismos ? Number(algarismos) : null);
          }}
        />
      ) : (
        <output>{valor ?? '?'}</output>
      )}
      <button type="button" aria-label="Somar um" onClick={() => aoMudar((valor ?? 0) + 1)}>
        +
      </button>
    </fieldset>
  );
}
