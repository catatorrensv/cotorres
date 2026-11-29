#!/usr/bin/env bash
# Aplica les migracions i les proves SQL sobre una BD Postgres local nova.
# Ús: supabase/tests/run.sh   (cal un Postgres local; psql com a superusuari)
set -euo pipefail
DIR="$(cd "$(dirname "$0")/.." && pwd)"
DB=cotorrades_test
PSQL=(psql -v ON_ERROR_STOP=1 -q -X -o /dev/null)
"${PSQL[@]}" -d postgres -c "drop database if exists $DB" -c "create database $DB"
"${PSQL[@]}" -d $DB -f "$DIR/tests/stub_supabase.sql"
for f in "$DIR"/migrations/*.sql; do
  echo "→ $(basename "$f")"
  "${PSQL[@]}" -d $DB -f "$f"
done
echo "→ seed.sql"
"${PSQL[@]}" -d $DB -f "$DIR/seed.sql"
for f in "$DIR"/tests/test_*.sql; do
  echo "→ $(basename "$f")"
  "${PSQL[@]}" -d $DB -f "$f"
done
echo "✔ Totes les proves SQL han passat"
