#!/bin/sh
# Runs a command against the LOCAL Supabase stack, never the project in
# .env.local (variables already set win over that file in Next.js).
#   sh scripts/with-local-supabase.sh npm run dev
set -e
status=$(supabase status -o env 2>/dev/null) || { echo "Local Supabase is not running. Start it with: supabase start" >&2; exit 1; }
eval "$(printf '%s\n' "$status" | grep -E '^(API_URL|ANON_KEY|SERVICE_ROLE_KEY|MAILPIT_URL|INBUCKET_URL)=')"
case "$API_URL" in
  http://127.0.0.1:*|http://localhost:*) ;;
  *) echo "Refusing to run: the Supabase URL is not local." >&2; exit 1 ;;
esac
export NEXT_PUBLIC_SUPABASE_URL="$API_URL" NEXT_PUBLIC_SUPABASE_ANON_KEY="$ANON_KEY" SUPABASE_SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY"
export TEST_SUPABASE_URL="$API_URL" TEST_SUPABASE_ANON_KEY="$ANON_KEY" TEST_SUPABASE_SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY"
# Rent reminders: off, or a stand-in server. Never the real key or Resend.
export RESEND_API_KEY="${TEST_EMAIL_URL:+test-key}" RENT_EMAIL_FROM="Rentals <rent@example.test>" RESEND_API_URL="http://127.0.0.1:9"
case "$TEST_EMAIL_URL" in
  "") ;;
  http://127.0.0.1:*) RESEND_API_URL="$TEST_EMAIL_URL" ;;
  *) echo "Refusing to run: TEST_EMAIL_URL is not local." >&2; exit 1 ;;
esac
export NEXT_TELEMETRY_DISABLED=1
exec "$@"
