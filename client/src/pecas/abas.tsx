import './abas.css';

type Props = {
  /** O nome do conjunto, para o leitor de tela: "Partes do Estoque". */
  nome: string;
  abas: readonly { texto: string; href: string }[];
  /** O endereço da aba escolhida. Cada aba tem o seu, e o "voltar" do celular funciona. */
  atual: string;
};

export function Abas({ nome, abas, atual }: Props) {
  return (
    <nav className="abas" aria-label={nome}>
      {abas.map(({ texto, href }) => (
        <a key={href} href={href} aria-current={href === atual ? 'page' : undefined}>
          {texto}
        </a>
      ))}
    </nav>
  );
}
