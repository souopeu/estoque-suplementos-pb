-- O que o Prisma 5 não escreve sozinho. As regras "nunca", "um só" e "só inclui" ficam
-- no banco para valer mesmo se o programa tiver um defeito.

ALTER TABLE "Lote" ADD CONSTRAINT lote_nunca_negativo CHECK (quantidade >= 0);
ALTER TABLE "VendaItem" ADD CONSTRAINT item_inteiro_positivo CHECK (quantidade > 0 AND total >= 0);
ALTER TABLE "Configuracao" ADD CONSTRAINT uma_linha_so CHECK (id = 1);
CREATE UNIQUE INDEX um_caixa_aberto ON "Caixa" ((true)) WHERE "fechadoEm" IS NULL;

CREATE FUNCTION so_inclui() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% não se altera nem se apaga: grave outro lançamento', TG_TABLE_NAME;
END
$$;

CREATE TRIGGER so_inclui BEFORE UPDATE OR DELETE OR TRUNCATE ON "HistoricoPreco"
  FOR EACH STATEMENT EXECUTE FUNCTION so_inclui();
CREATE TRIGGER so_inclui BEFORE UPDATE OR DELETE OR TRUNCATE ON "MovimentoCaixa"
  FOR EACH STATEMENT EXECUTE FUNCTION so_inclui();
CREATE TRIGGER so_inclui BEFORE UPDATE OR DELETE OR TRUNCATE ON "MovimentoEstoque"
  FOR EACH STATEMENT EXECUTE FUNCTION so_inclui();
CREATE TRIGGER so_inclui BEFORE UPDATE OR DELETE OR TRUNCATE ON "PagamentoVenda"
  FOR EACH STATEMENT EXECUTE FUNCTION so_inclui();

-- O sistema entra no banco como "app", que não é dono de nada. Ele nasce sem senha e sem
-- poder entrar: quem instala libera com ALTER ROLE app LOGIN PASSWORD, fora do código.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'app') THEN
    CREATE ROLE app NOLOGIN;
  END IF;
END
$$;

-- Tabela por tabela, e não ALL TABLES, para a lista de migrações do Prisma ficar de fora.
GRANT USAGE ON SCHEMA public TO app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO app;
GRANT SELECT, INSERT ON
  "Caixa", "Configuracao", "Gravacao", "HistoricoPreco", "Lote", "MovimentoCaixa",
  "MovimentoEstoque", "PagamentoVenda", "Produto", "Usuario", "Venda", "VendaItem" TO app;
GRANT UPDATE ON "Caixa", "Configuracao", "Gravacao", "Lote", "Produto", "Usuario" TO app;
GRANT UPDATE ("canceladaNoCaixaId", "canceladaPorId", "canceladaEm") ON "Venda" TO app;
GRANT DELETE ON "Gravacao" TO app;
