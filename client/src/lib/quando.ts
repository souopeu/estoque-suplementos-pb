const NA_LOJA = { timeZone: 'America/Fortaleza' };
const DIA = new Intl.DateTimeFormat('pt-BR', { ...NA_LOJA, day: '2-digit', month: '2-digit', year: 'numeric' });
const HORA = new Intl.DateTimeFormat('pt-BR', { ...NA_LOJA, hour: '2-digit', minute: '2-digit' });

/** "hoje, 08:01", "21/12, 18:40" ou, se for de outro ano, "21/12/2025, 18:40". No relógio da loja. */
export function quando(instante: string): string {
  const data = new Date(instante);
  const [dia, hoje] = [DIA.format(data), DIA.format(new Date())];
  const semAno = dia.slice(0, 'dd/mm'.length);
  const curto = dia === hoje ? 'hoje' : dia === semAno + hoje.slice(semAno.length) ? semAno : dia;
  return `${curto}, ${HORA.format(data)}`;
}
