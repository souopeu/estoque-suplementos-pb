#!/bin/sh
# npm run dev: sobe o banco deste computador, aplica as migrações e liga o servidor, que entra no banco como "app".
set -e
cd "$(dirname "$0")"
export CHECKPOINT_DISABLE=1
banco=127.0.0.1:5436/estoque

# Só deste computador, fora do git. O segredo fica guardado para ninguém precisar entrar de novo a cada mudança no código.
if [ ! -f .env ]; then
  umask 077
  printf 'DATABASE_URL=postgresql://app@%s\nSEGREDO_SESSAO=%s\n' "$banco" "$(node -p 'crypto.randomBytes(32).toString("hex")')" > .env
fi

docker compose up --detach --wait
DATABASE_URL=postgresql://dono@$banco prisma migrate deploy
docker compose exec -T banco psql -qU dono -c 'ALTER ROLE app LOGIN' postgres
PORT=3080 exec tsx watch --env-file=.env src/server.ts
