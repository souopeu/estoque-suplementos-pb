/** Uma linha por fato, que a nuvem guarda por 30 dias. Só o número da pessoa: nunca senha, nome nem e-mail. */
export function registrar(evento: string, dados: { pessoa: number | null; por?: number }): void {
  console.info(JSON.stringify({ evento, ...dados }));
}
