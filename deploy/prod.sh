#!/bin/sh
# Обновляет прод до origin/prod и пересобирает контейнеры. Файл .env на сервере не трогает.
set -eu
cd /opt/smus
git fetch origin prod
git checkout prod
git reset --hard origin/prod
# Скрипт мог обновиться вместе с кодом: перечитать его один раз.
if [ "${SMUS_DEPLOY_REEXEC:-}" != "1" ]; then
  SMUS_DEPLOY_REEXEC=1 exec bash /opt/smus/deploy/prod.sh
fi
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build --remove-orphans
docker compose -f docker-compose.yml -f docker-compose.prod.yml ps
