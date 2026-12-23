#!/bin/sh
set -eu
# Сертификат монтируется только на сервере. Локально остаётся обычный HTTP.
if [ -f /etc/nginx/certs/fullchain.pem ] && [ -f /etc/nginx/certs/privkey.pem ]; then
    cp /etc/nginx/nginx-ssl.conf /etc/nginx/conf.d/default.conf
fi
exec /docker-entrypoint.sh "$@"
