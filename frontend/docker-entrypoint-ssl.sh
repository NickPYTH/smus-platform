#!/bin/sh
set -eu
# Сертификат СМУС монтируется только на сервере. Локально остаётся обычный HTTP.
if [ -f /etc/nginx/certs/fullchain.pem ] && [ -f /etc/nginx/certs/privkey.pem ]; then
    cp /etc/nginx/nginx-ssl.conf /etc/nginx/conf.d/default.conf
    if [ -f /etc/letsencrypt/live/team.smus-gts.ru/fullchain.pem ] && [ -f /etc/letsencrypt/live/team.smus-gts.ru/privkey.pem ]; then
        cat /etc/nginx/nginx-hinata-ssl.conf >> /etc/nginx/conf.d/default.conf
    else
        cat /etc/nginx/nginx-hinata-http.conf >> /etc/nginx/conf.d/default.conf
    fi
fi
exec /docker-entrypoint.sh "$@"
