#!/usr/bin/env bash
# Register (or inspect) the Vespor Telegram bot webhook.
#
# Prereqs (set in your shell or a .env you `source`):
#   TELEGRAM_BOT_TOKEN      — from @BotFather (/newbot)
#   TELEGRAM_WEBHOOK_SECRET  — any secret string; Telegram echoes it back in the
#                             X-Telegram-Bot-Api-Secret-Token header (the route verifies it)
# Optional:
#   WEBHOOK_URL             — defaults to the prod route below
#   TELEGRAM_API_BASE       — defaults to Telegram cloud; set for a self-hosted
#                             tdlib/telegram-bot-api server
#
# Usage:
#   ./scripts/setup-telegram-webhook.sh          # register the webhook
#   ./scripts/setup-telegram-webhook.sh info     # show current webhook status
#   ./scripts/setup-telegram-webhook.sh delete   # remove the webhook

set -euo pipefail

: "${TELEGRAM_BOT_TOKEN:?Set TELEGRAM_BOT_TOKEN (from @BotFather)}"
API_BASE="${TELEGRAM_API_BASE:-https://api.telegram.org}"
WEBHOOK_URL="${WEBHOOK_URL:-https://vespor.app/api/webhooks/telegram}"
BOT="${API_BASE}/bot${TELEGRAM_BOT_TOKEN}"

case "${1:-set}" in
  info)
    curl -fsS "${BOT}/getWebhookInfo" | sed 's/,/,\n/g'
    ;;
  delete)
    curl -fsS -X POST "${BOT}/deleteWebhook" -d "drop_pending_updates=true"
    echo
    ;;
  set)
    : "${TELEGRAM_WEBHOOK_SECRET:?Set TELEGRAM_WEBHOOK_SECRET (any secret; the route verifies it)}"
    echo "Registering webhook → ${WEBHOOK_URL}"
    curl -fsS -X POST "${BOT}/setWebhook" \
      --data-urlencode "url=${WEBHOOK_URL}" \
      --data-urlencode "secret_token=${TELEGRAM_WEBHOOK_SECRET}" \
      --data-urlencode "allowed_updates=[\"message\"]"
    echo
    echo "Done. Verify with: $0 info"
    ;;
  *)
    echo "Usage: $0 [set|info|delete]" >&2; exit 1 ;;
esac
