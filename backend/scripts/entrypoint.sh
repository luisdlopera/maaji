#!/bin/sh

set -eu

ROLE="${1:-web}"
DB_HOST="${DB_HOST:-db}"
DB_PORT="${DB_PORT:-5432}"
REDIS_HOST="${REDIS_HOST:-redis}"
REDIS_PORT="${REDIS_PORT:-6379}"
DEBUG="${DEBUG:-0}"

wait_for_service() {
  host="$1"
  port="$2"
  name="$3"

  echo "Waiting for ${name} on ${host}:${port}..."
  while ! nc -z "$host" "$port"; do
    sleep 1
  done
  echo "${name} is available"
}

start_web() {
  wait_for_service "$DB_HOST" "$DB_PORT" "PostgreSQL"

  echo "Applying database migrations..."
  python manage.py migrate --noinput

  echo "Collecting static files..."
  python manage.py collectstatic --noinput

  if [ "$DEBUG" = "1" ]; then
    echo "Starting Django development server..."
    exec python manage.py runserver 0.0.0.0:8000
  fi

  echo "Starting Gunicorn..."
  exec gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers 3 --timeout 120
}

start_worker() {
  wait_for_service "$DB_HOST" "$DB_PORT" "PostgreSQL"
  wait_for_service "$REDIS_HOST" "$REDIS_PORT" "Redis"

  echo "Starting Celery worker..."
  exec celery -A config worker --loglevel=info
}

case "$ROLE" in
  web)
    start_web
    ;;
  worker)
    start_worker
    ;;
  *)
    exec "$@"
    ;;
esac
