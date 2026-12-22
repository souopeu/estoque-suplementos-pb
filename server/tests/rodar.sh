#!/bin/sh
# npm test            roda tudo e exige 80% de cobertura
# npm test -- banco   roda só tests/banco.test.ts
#
# Cada arquivo de teste copia o banco "modelo", montado aqui pelas migrações de verdade.
# As cópias ficam até a próxima vez, para dar para olhar o que falhou.
set -e
cd "$(dirname "$0")/.."
export CHECKPOINT_DISABLE=1

docker compose up --detach --wait
docker compose exec -T banco psql -qU dono postgres <<'SQL'
SELECT format('DROP DATABASE %I WITH (FORCE)', datname) FROM pg_database WHERE datname ~ '^(modelo|teste_)' \gexec
SQL
modelo=postgresql://dono@127.0.0.1:5436/modelo
DATABASE_URL=$modelo prisma migrate deploy
prisma migrate diff --exit-code --from-url "$modelo" --to-schema-datamodel prisma/schema.prisma ||
  { echo 'O schema.prisma e as migrações não dizem a mesma coisa.'; exit 1; }
docker compose exec -T banco psql -qU dono -c 'ALTER ROLE app LOGIN' postgres

if [ -n "$1" ]; then
  exec node --import tsx --test "tests/$1.test.ts"
fi
exec node --import tsx --test \
  --experimental-test-coverage --test-coverage-include='src/**' \
  --test-coverage-lines=80 --test-coverage-branches=80 --test-coverage-functions=80 \
  'tests/*.test.ts'
