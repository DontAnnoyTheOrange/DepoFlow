#!/usr/bin/env bash
DATA="${STACK_DATA:-/tmp/depoflow-pg}"
PGBIN="${PGBIN:-/usr/lib/postgresql/16/bin}"
pkill -f "local-stack/gateway.mjs" || true
pkill -x postgrest || true
pkill -f "auth serve" || true
if [ "$(id -u)" = 0 ]; then su postgres -c "$PGBIN/pg_ctl -D $DATA/db -m immediate stop" || true
else "$PGBIN/pg_ctl" -D "$DATA/db" -m immediate stop || true; fi
