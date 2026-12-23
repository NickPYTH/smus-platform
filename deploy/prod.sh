#!/bin/sh
# Обновляет прод до origin/prod и пересобирает контейнеры. Файл .env на сервере не трогает.
set -eu
cd /opt/smus
git fetch origin prod
git checkout prod
git reset --hard origin/prod
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build --remove-orphans
docker compose -f docker-compose.yml -f docker-compose.prod.yml ps
