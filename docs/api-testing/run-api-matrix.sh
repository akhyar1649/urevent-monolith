#!/usr/bin/env bash
set -u

BASE_URL="${API_URL:-http://127.0.0.1:4001/api/v1}"
ROOT_URL="${BASE_URL%/api/v1}"
REPORT_FILE="${REPORT_FILE:-}"
TMP_DIR="$(mktemp -d)"
CUSTOMER_COOKIE="$TMP_DIR/customer.cookies"
ORGANIZER_COOKIE="$TMP_DIR/organizer.cookies"
STAFF_COOKIE="$TMP_DIR/staff.cookies"
ADMIN_COOKIE="$TMP_DIR/admin.cookies"
NEW_USER_COOKIE="$TMP_DIR/new-user.cookies"
PASS_COUNT=0
FAIL_COUNT=0
TEST_EVENT_ID=""
TEST_TICKET_ID=""
TEST_ORDER_ID=""
TEST_RESERVATION_ID=""
TEST_ORGANIZER_ID=""
NEW_USER_ID=""
LAST_STATUS=""
LAST_BODY=""

START_DATE="$(date -u -d '+2 days' '+%Y-%m-%dT19:00:00.000Z')"
END_DATE="$(date -u -d '+2 days 3 hours' '+%Y-%m-%dT22:00:00.000Z')"
SALES_START="$(date -u -d '-1 day' '+%Y-%m-%dT00:00:00.000Z')"
SALES_END="$(date -u -d '+5 days' '+%Y-%m-%dT23:59:59.000Z')"
TEST_SLUG="api-audit-${EPOCHSECONDS:-$(date +%s)}"
NEW_EMAIL="api-audit-${EPOCHSECONDS:-$(date +%s)}@example.com"

cleanup() {
  if [[ -n "$TEST_EVENT_ID" || -n "$NEW_USER_ID" ]]; then
    local cleanup_sql="BEGIN;"
    if [[ -n "$TEST_EVENT_ID" ]]; then cleanup_sql+=" DELETE FROM \"Order\" WHERE \"eventId\" = '$TEST_EVENT_ID'; DELETE FROM \"Event\" WHERE \"id\" = '$TEST_EVENT_ID';"; fi
    if [[ -n "$NEW_USER_ID" ]]; then cleanup_sql+=" DELETE FROM \"User\" WHERE \"id\" = '$NEW_USER_ID';"; fi
    cleanup_sql+=" COMMIT;"
    printf '%s\n' "$cleanup_sql" | (cd "$(dirname "$0")/../../apps/api" && npx prisma db execute --stdin >/dev/null 2>&1 || true)
  fi
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT

redacted_summary() {
  if printf '%s' "$LAST_BODY" | jq -e . >/dev/null 2>&1; then
    printf '%s' "$LAST_BODY" | jq -c 'if type == "object" and has("devToken") then .devToken = "<redacted>" else . end' | cut -c1-260
  else
    printf '%s' "$LAST_BODY" | tr '\n' ' ' | cut -c1-260
  fi
}

request() {
  local method="$1" path="$2" cookie="${3:-}" body="${4:-}" raw
  local args=(-sS -X "$method" -H 'Accept: application/json' -w $'\n__HTTP__%{http_code}')
  [[ -n "$cookie" ]] && args+=(-b "$cookie" -c "$cookie")
  if [[ -n "$body" ]]; then
    args+=(-H 'Content-Type: application/json' --data-raw "$body")
  fi
  raw="$(curl "${args[@]}" "$BASE_URL$path" 2>/dev/null)"
  LAST_STATUS="${raw##*__HTTP__}"
  LAST_BODY="${raw%__HTTP__*}"
  LAST_BODY="${LAST_BODY%$'\n'}"
}

expect() {
  local name="$1" method="$2" path="$3" cookie="${4:-}" expected="$5" body="${6:-}" actual summary
  request "$method" "$path" "$cookie" "$body"
  actual="$LAST_STATUS"
  summary="$(redacted_summary)"
  if [[ ",$expected," == *",$actual,"* ]]; then
    PASS_COUNT=$((PASS_COUNT + 1))
    printf 'PASS|%s|%s|%s|%s|%s\n' "$name" "$method" "$path" "$actual" "$summary"
  else
    FAIL_COUNT=$((FAIL_COUNT + 1))
    printf 'FAIL|%s|%s|%s|expected=%s actual=%s|%s\n' "$name" "$method" "$path" "$expected" "$actual" "$summary"
  fi
}

expect_root() {
  local name="$1" method="$2" path="$3" expected="$4" actual raw summary
  raw="$(curl -sS -X "$method" -H 'Accept: application/json' -w $'\n__HTTP__%{http_code}' "$ROOT_URL$path" 2>/dev/null)"
  actual="${raw##*__HTTP__}"
  summary="${raw%__HTTP__*}"
  summary="$(printf '%s' "$summary" | tr '\n' ' ' | cut -c1-260)"
  if [[ ",$expected," == *",$actual,"* ]]; then
    PASS_COUNT=$((PASS_COUNT + 1))
    printf 'PASS|%s|%s|%s|%s|%s\n' "$name" "$method" "$path" "$actual" "$summary"
  else
    FAIL_COUNT=$((FAIL_COUNT + 1))
    printf 'FAIL|%s|%s|%s|expected=%s actual=%s|%s\n' "$name" "$method" "$path" "$expected" "$actual" "$summary"
  fi
}

json_field() { printf '%s' "$LAST_BODY" | jq -r "$1"; }

echo "# API matrix: $BASE_URL"

# Public/operational endpoints
expect "health live" GET /health/live "" 200
expect "health ready" GET /health/ready "" 200
expect "health aggregate" GET /health "" 200
expect_root "swagger docs" GET /docs 200
expect "event list default" GET '/events?page=1&pageSize=20' "" 200
EVENT_ID="$(json_field '.data[0].id')"
EVENT_SLUG="$(json_field '.data[0].slug')"
TICKET_ID="$(json_field '.data[0].tickets[0].id')"
ORGANIZER_SLUG="$(json_field '.data[0].organizer.slug // "sora-collective"')"
BEFORE_TOTAL="$(json_field '.meta.total')"
expect "event list search" GET '/events?q=Sunset&category=Music&city=Jakarta&minPrice=100000&maxPrice=300000&page=1&pageSize=10' "" 200
expect "event list invalid page" GET '/events?page=0' "" 400
expect "event list invalid page size" GET '/events?pageSize=101' "" 400
expect "event list invalid number" GET '/events?minPrice=abc' "" 400
expect "event list invalid date" GET '/events?from=not-a-date' "" 400
expect "event detail valid" GET "/events/$EVENT_SLUG" "" 200
expect "event detail missing" GET '/events/does-not-exist' "" 404
expect "organizer public valid" GET "/organizers/$ORGANIZER_SLUG" "" 200
expect "organizer public missing" GET '/organizers/does-not-exist' "" 404

# Authentication and session lifecycle
expect "me without auth" GET /auth/me "" 401
expect "refresh without auth" POST /auth/refresh "" 401
expect "register valid" POST /auth/register "$NEW_USER_COOKIE" 201 "{\"name\":\"API Audit User\",\"email\":\"$NEW_EMAIL\",\"password\":\"AuditPass123!\",\"phone\":\"+628111111111\"}"
NEW_USER_ID="$(json_field '.user.id')"
NEW_ORGANIZER_SLUG="api-audit-organizer-${EPOCHSECONDS:-$(date +%s)}"
expect "organizer profile upsert valid" POST /organizer/profile "$NEW_USER_COOKIE" 201 "{\"name\":\"API Audit Organizer\",\"slug\":\"$NEW_ORGANIZER_SLUG\",\"description\":\"Created by API matrix\",\"contactEmail\":\"$NEW_EMAIL\",\"socialLinks\":{\"instagram\":\"@api-audit\"}}"
expect "organizer profile upsert duplicate slug" POST /organizer/profile "$NEW_USER_COOKIE" 409 '{"name":"Duplicate Organizer","slug":"sora-collective","contactEmail":"duplicate-api-audit@example.com"}'
expect "new organizer profile current" GET /organizer/profile "$NEW_USER_COOKIE" 200
expect "new organizer profile patch valid" PATCH /organizer/profile "$NEW_USER_COOKIE" 200 '{"description":"Updated organizer profile"}'
cp "$NEW_USER_COOKIE" "$TMP_DIR/new-user-before-refresh.cookies"
expect "new organizer refresh role" POST /auth/refresh "$NEW_USER_COOKIE" 201
expect "old refresh token replay rejected" POST /auth/refresh "$TMP_DIR/new-user-before-refresh.cookies" 401
expect "register duplicate" POST /auth/register "$NEW_USER_COOKIE" 409 "{\"name\":\"API Audit User\",\"email\":\"$NEW_EMAIL\",\"password\":\"AuditPass123!\"}"
expect "register invalid password" POST /auth/register "" 400 "{\"name\":\"Weak User\",\"email\":\"weak-$EPOCHSECONDS@example.com\",\"password\":\"password\"}"
expect "register blank name" POST /auth/register "" 400 "{\"name\":\"  \",\"email\":\"blank-$EPOCHSECONDS@example.com\",\"password\":\"AuditPass123!\"}"
expect "register unknown property" POST /auth/register "" 400 "{\"name\":\"Extra User\",\"email\":\"extra-$EPOCHSECONDS@example.com\",\"password\":\"AuditPass123!\",\"unexpected\":true}"
expect "login customer valid" POST /auth/login "$CUSTOMER_COOKIE" 201 '{"email":"dimas@example.com","password":"Password123!"}'
expect "login wrong password" POST /auth/login "" 401 '{"email":"dimas@example.com","password":"wrong-password"}'
expect "login malformed email" POST /auth/login "" 400 '{"email":"not-an-email","password":"Password123!"}'
expect "login missing password" POST /auth/login "" 400 '{"email":"dimas@example.com"}'
expect "login unknown property" POST /auth/login "" 400 '{"email":"dimas@example.com","password":"Password123!","unexpected":true}'
expect "me customer valid" GET /auth/me "$CUSTOMER_COOKIE" 200
expect "refresh customer valid" POST /auth/refresh "$CUSTOMER_COOKIE" 201
expect "forgot existing" POST /auth/forgot-password "" 201 '{"email":"dimas@example.com"}'
FORGOT_TOKEN="$(json_field '.devToken')"
expect "forgot new organizer" POST /auth/forgot-password "" 201 "{\"email\":\"$NEW_EMAIL\"}"
NEW_FORGOT_TOKEN="$(json_field '.devToken')"
expect "reset valid" POST /auth/reset-password "" 201 "{\"token\":\"$NEW_FORGOT_TOKEN\",\"password\":\"ResetPass123!\"}"
expect "login after reset" POST /auth/login "$NEW_USER_COOKIE" 201 "{\"email\":\"$NEW_EMAIL\",\"password\":\"ResetPass123!\"}"
expect "forgot unknown accepted" POST /auth/forgot-password "" 201 '{"email":"unknown-api-audit@example.com"}'
expect "forgot invalid email" POST /auth/forgot-password "" 400 '{"email":"not-an-email"}'
expect "reset invalid token" POST /auth/reset-password "" 401 '{"token":"invalid-token","password":"NewPass123!"}'
expect "reset invalid password" POST /auth/reset-password "" 400 "{\"token\":\"$FORGOT_TOKEN\",\"password\":\"weak\"}"
expect "logout customer" POST /auth/logout "$CUSTOMER_COOKIE" 201
expect "me after logout" GET /auth/me "$CUSTOMER_COOKIE" 401
expect "login customer again" POST /auth/login "$CUSTOMER_COOKIE" 201 '{"email":"dimas@example.com","password":"Password123!"}'

# Customer profile, notifications, reservation, and order validation
expect "profile get" GET /me/profile "$CUSTOMER_COOKIE" 200
expect "profile patch valid" PATCH /me/profile "$CUSTOMER_COOKIE" 200 '{"name":"Dimas API Audit","phone":"+628122222222"}'
expect "profile patch invalid name" PATCH /me/profile "$CUSTOMER_COOKIE" 400 '{"name":""}'
expect "profile patch forbidden email" PATCH /me/profile "$CUSTOMER_COOKIE" 400 '{"email":"new@example.com"}'
expect "notifications list" GET /notifications "$CUSTOMER_COOKIE" 200
expect "notifications read all" POST /notifications/read-all "$CUSTOMER_COOKIE" 201
expect "notification malformed id" PATCH /notifications/not-a-uuid/read "$CUSTOMER_COOKIE" 400
expect "notification missing id" PATCH /notifications/00000000-0000-4000-8000-000000000099/read "$CUSTOMER_COOKIE" 404
expect "orders list empty-or-existing" GET /me/orders "$CUSTOMER_COOKIE" 200
expect "order malformed id" GET /orders/not-a-uuid "$CUSTOMER_COOKIE" 400
expect "payment malformed id" POST /payments/not-a-uuid "$CUSTOMER_COOKIE" 400
expect "reservation missing fields" POST /reservations "$CUSTOMER_COOKIE" 400 '{}'
expect "reservation invalid ticket id" POST /reservations "$CUSTOMER_COOKIE" 400 '{"ticketTypeId":"not-a-uuid","quantity":1}'
expect "reservation invalid quantity" POST /reservations "$CUSTOMER_COOKIE" 400 "{\"ticketTypeId\":\"$TICKET_ID\",\"quantity\":0}"
expect "reservation max purchase conflict" POST /reservations "$CUSTOMER_COOKIE" 409 "{\"ticketTypeId\":\"$TICKET_ID\",\"quantity\":99}"
expect "reservation valid" POST /reservations "$CUSTOMER_COOKIE" 201 "{\"ticketTypeId\":\"$TICKET_ID\",\"quantity\":1}"
TEST_RESERVATION_ID="$(json_field '.id')"
expect "reservation get valid" GET "/reservations/$TEST_RESERVATION_ID" "$CUSTOMER_COOKIE" 200
expect "order invalid reservation" POST /orders "$CUSTOMER_COOKIE" 404 '{"reservationId":"00000000-0000-4000-8000-000000000099"}'
expect "reservation cancel valid" DELETE "/reservations/$TEST_RESERVATION_ID" "$CUSTOMER_COOKIE" 200
expect "reservation cancel again idempotent" DELETE "/reservations/$TEST_RESERVATION_ID" "$CUSTOMER_COOKIE" 200

# Role logins and organizer/customer RBAC
expect "login organizer" POST /auth/login "$ORGANIZER_COOKIE" 201 '{"email":"raka@soracollective.id","password":"Password123!"}'
expect "login staff" POST /auth/login "$STAFF_COOKIE" 201 '{"email":"staff@example.com","password":"Password123!"}'
expect "login admin" POST /auth/login "$ADMIN_COOKIE" 201 '{"email":"admin@example.com","password":"Password123!"}'
expect "customer blocked organizer events" GET /organizer/events "$CUSTOMER_COOKIE" 403
expect "staff blocked organizer events" GET /organizer/events "$STAFF_COOKIE" 403
expect "organizer events" GET /organizer/events "$ORGANIZER_COOKIE" 200
expect "organizer analytics" GET /organizer/analytics "$ORGANIZER_COOKIE" 200
expect "organizer profile" GET /organizer/profile "$ORGANIZER_COOKIE" 200
expect "customer missing organizer profile" GET /organizer/profile "$CUSTOMER_COOKIE" 404
expect "organizer profile invalid body" PATCH /organizer/profile "$ORGANIZER_COOKIE" 400 '{"contactEmail":"not-an-email"}'
expect "organizer profile unknown property" PATCH /organizer/profile "$ORGANIZER_COOKIE" 400 '{"unexpected":true}'
expect "organizer orders" GET /organizer/orders "$ORGANIZER_COOKIE" 200
expect "upload unauthorized" POST /uploads/presign "" 401 '{"folder":"events","mimeType":"image/png","size":1000}'
expect "upload metadata-only valid" POST /uploads/presign "$ORGANIZER_COOKIE" 201 '{"folder":"events","mimeType":"image/png","size":1000}'
expect "upload invalid folder" POST /uploads/presign "$ORGANIZER_COOKIE" 400 '{"folder":"unknown","mimeType":"image/png","size":1000}'
expect "upload invalid mime" POST /uploads/presign "$ORGANIZER_COOKIE" 400 '{"folder":"events","mimeType":"application/pdf","size":1000}'
expect "upload oversized" POST /uploads/presign "$ORGANIZER_COOKIE" 400 '{"folder":"events","mimeType":"image/png","size":5242881}'

# Organizer event/ticket CRUD and cache invalidation
CREATE_EVENT_BODY="{\"name\":\"API Audit Event\",\"slug\":\"$TEST_SLUG\",\"description\":\"Created by API matrix\",\"longDescription\":\"Long description\",\"category\":\"Music\",\"startDate\":\"$START_DATE\",\"endDate\":\"$END_DATE\",\"venue\":\"API Test Venue\",\"city\":\"Jakarta\",\"tags\":[\"API\"],\"ticketTypes\":[{\"name\":\"Audit Pass\",\"price\":100000,\"quantity\":20,\"salesStart\":\"$SALES_START\",\"salesEnd\":\"$SALES_END\",\"maxPurchase\":5,\"status\":\"ACTIVE\"}]}"
expect "organizer create event invalid body" POST /organizer/events "$ORGANIZER_COOKIE" 400 '{}'
expect "organizer create event unknown property" POST /organizer/events "$ORGANIZER_COOKIE" 400 "$(printf '%s' "$CREATE_EVENT_BODY" | jq -c '.unexpected=true')"
expect "organizer create event valid" POST /organizer/events "$ORGANIZER_COOKIE" 201 "$CREATE_EVENT_BODY"
TEST_EVENT_ID="$(json_field '.id')"
TEST_TICKET_ID="$(json_field '.tickets[0].id')"
expect "organizer create duplicate slug" POST /organizer/events "$ORGANIZER_COOKIE" 409 "$CREATE_EVENT_BODY"
expect "organizer update event valid" PATCH "/organizer/events/$TEST_EVENT_ID" "$ORGANIZER_COOKIE" 200 '{"description":"Updated by API matrix"}'
expect "organizer update event malformed id" PATCH /organizer/events/not-a-uuid "$ORGANIZER_COOKIE" 400 '{}'
expect "organizer add ticket valid" POST "/events/$TEST_EVENT_ID/ticket-types" "$ORGANIZER_COOKIE" 201 "{\"name\":\"VIP Audit\",\"price\":250000,\"quantity\":5,\"salesStart\":\"$SALES_START\",\"salesEnd\":\"$SALES_END\",\"maxPurchase\":2}"
NEW_TICKET_ID="$(json_field '.id')"
expect "customer blocked ticket type create" POST "/events/$TEST_EVENT_ID/ticket-types" "$CUSTOMER_COOKIE" 403 "{\"name\":\"Blocked\",\"price\":1,\"quantity\":1,\"salesStart\":\"$SALES_START\",\"salesEnd\":\"$SALES_END\",\"maxPurchase\":1}"
expect "organizer add ticket invalid status" POST "/events/$TEST_EVENT_ID/ticket-types" "$ORGANIZER_COOKIE" 400 "{\"name\":\"Bad\",\"price\":1,\"quantity\":1,\"salesStart\":\"$SALES_START\",\"salesEnd\":\"$SALES_END\",\"maxPurchase\":1,\"status\":\"BROKEN\"}"
expect "organizer update ticket valid" PATCH "/events/$TEST_EVENT_ID/ticket-types/$NEW_TICKET_ID" "$ORGANIZER_COOKIE" 200 '{"name":"VIP Audit Updated","status":"INACTIVE"}'
expect "organizer update ticket malformed id" PATCH "/events/$TEST_EVENT_ID/ticket-types/not-a-uuid" "$ORGANIZER_COOKIE" 400 '{}'
expect "organizer publish event" POST "/organizer/events/$TEST_EVENT_ID/publish" "$ORGANIZER_COOKIE" 201
expect "public event detail after publish" GET "/events/$TEST_SLUG" "" 200
expect "public catalog after publish" GET '/events?page=1&pageSize=20' "" 200
AFTER_TOTAL="$(json_field '.meta.total')"
if [[ "$AFTER_TOTAL" == "$((BEFORE_TOTAL + 1))" ]]; then
  PASS_COUNT=$((PASS_COUNT + 1)); printf 'PASS|public catalog cache invalidation|ASSERT|/events|total=%s|published event visible\n' "$AFTER_TOTAL"
else
  FAIL_COUNT=$((FAIL_COUNT + 1)); printf 'FAIL|public catalog cache invalidation|ASSERT|/events|expected total=%s actual=%s|published event missing or cache stale\n' "$((BEFORE_TOTAL + 1))" "$AFTER_TOTAL"
fi

# Admin read and moderation endpoints
expect "admin blocked customer" GET /admin/users "$CUSTOMER_COOKIE" 403
expect "admin users" GET /admin/users "$ADMIN_COOKIE" 200
expect "admin organizers" GET /admin/organizers "$ADMIN_COOKIE" 200
TEST_ORGANIZER_ID="$(json_field 'map(select(.slug == "sora-collective"))[0].id')"
expect "admin events" GET /admin/events "$ADMIN_COOKIE" 200
expect "admin transactions" GET /admin/transactions "$ADMIN_COOKIE" 200
expect "admin refunds" GET /admin/refunds "$ADMIN_COOKIE" 200
expect "admin audit logs" GET /admin/audit-logs "$ADMIN_COOKIE" 200
expect "admin event malformed id" PATCH /admin/events/not-a-uuid/status "$ADMIN_COOKIE" 400 '{"status":"DRAFT"}'
expect "admin event invalid status" PATCH "/admin/events/$TEST_EVENT_ID/status" "$ADMIN_COOKIE" 400 '{"status":"BROKEN"}'
expect "admin event status draft" PATCH "/admin/events/$TEST_EVENT_ID/status" "$ADMIN_COOKIE" 200 '{"status":"DRAFT"}'
expect "admin event status published" PATCH "/admin/events/$TEST_EVENT_ID/status" "$ADMIN_COOKIE" 200 '{"status":"PUBLISHED"}'
expect "admin organizer invalid status" PATCH "/admin/organizers/$TEST_ORGANIZER_ID/status" "$ADMIN_COOKIE" 400 '{"status":"BROKEN"}'
expect "admin organizer status suspended" PATCH "/admin/organizers/$TEST_ORGANIZER_ID/status" "$ADMIN_COOKIE" 200 '{"status":"SUSPENDED"}'
expect "suspended organizer public profile hidden" GET /organizers/sora-collective "" 404
expect "admin organizer status active" PATCH "/admin/organizers/$TEST_ORGANIZER_ID/status" "$ADMIN_COOKIE" 200 '{"status":"ACTIVE"}'

# Payment/webhook, e-ticket, and check-in. Test server is started with local signing keys.
expect "reservation for webhook" POST /reservations "$CUSTOMER_COOKIE" 201 "{\"ticketTypeId\":\"$TEST_TICKET_ID\",\"quantity\":2}"
WEBHOOK_RESERVATION_ID="$(json_field '.id')"
expect "order create valid" POST /orders "$CUSTOMER_COOKIE" 201 "{\"reservationId\":\"$WEBHOOK_RESERVATION_ID\",\"paymentMethod\":\"QRIS\"}"
TEST_ORDER_ID="$(json_field '.id')"
ORDER_REFERENCE="$(json_field '.reference')"
ORDER_TOTAL="$(json_field '.total')"
WEBHOOK_SIGNATURE="$(node -e 'const crypto=require("node:crypto"); process.stdout.write(crypto.createHash("sha512").update(process.argv[1]).digest("hex"))' "${ORDER_REFERENCE}200${ORDER_TOTAL}.00test-server-key")"
WEBHOOK_BODY="{\"order_id\":\"$ORDER_REFERENCE\",\"transaction_status\":\"settlement\",\"status_code\":\"200\",\"gross_amount\":\"$ORDER_TOTAL.00\",\"signature_key\":\"$WEBHOOK_SIGNATURE\",\"transaction_id\":\"api-audit-tx-$EPOCHSECONDS\",\"payment_type\":\"qris\",\"fraud_status\":\"accept\"}"
expect "webhook missing body" POST /payments/midtrans/webhook "" 400 '{}'
expect "webhook invalid signature" POST /payments/midtrans/webhook "" 401 "$(printf '%s' "$WEBHOOK_BODY" | jq -c '.signature_key="bad"')"
expect "webhook settlement valid" POST /payments/midtrans/webhook "" 201 "$WEBHOOK_BODY"
expect "webhook duplicate idempotent" POST /payments/midtrans/webhook "" 201 "$WEBHOOK_BODY"
expect "order paid after webhook" GET "/orders/$TEST_ORDER_ID" "$CUSTOMER_COOKIE" 200
PAYMENT_STATUS="$(json_field '.status')"
TICKET_ID_ONE="$(json_field '.tickets[0].id')"
TICKET_CODE_ONE="$(json_field '.tickets[0].code')"
TICKET_SIGNATURE_ONE="$(json_field '.tickets[0].qrSignature')"
TICKET_ID_TWO="$(json_field '.tickets[1].id')"
TICKET_CODE_TWO="$(json_field '.tickets[1].code')"
TICKET_SIGNATURE_TWO="$(json_field '.tickets[1].qrSignature')"
expect "organizer orders after payment" GET /organizer/orders "$ORGANIZER_COOKIE" 200
expect "ticket get customer" GET "/tickets/$TICKET_ID_ONE" "$CUSTOMER_COOKIE" 200
expect "ticket malformed id" GET /tickets/not-a-uuid "$CUSTOMER_COOKIE" 400
expect "payment already paid conflict" POST "/payments/$TEST_ORDER_ID" "$CUSTOMER_COOKIE" 409
expect "check-in unauthorized" POST "/tickets/$TICKET_CODE_ONE/check-in" "" 401 '{}'
expect "check-in missing signature" POST "/tickets/$TICKET_CODE_ONE/check-in" "$STAFF_COOKIE" 201 "{\"eventId\":\"$TEST_EVENT_ID\"}"
expect "check-in wrong signature" POST "/tickets/$TICKET_CODE_ONE/check-in" "$STAFF_COOKIE" 201 "{\"eventId\":\"$TEST_EVENT_ID\",\"signature\":\"bad\"}"
expect "check-in invalid event id" POST "/tickets/$TICKET_CODE_ONE/check-in" "$STAFF_COOKIE" 400 '{"eventId":"not-a-uuid"}'
expect "check-in wrong event" POST "/tickets/$TICKET_CODE_ONE/check-in" "$STAFF_COOKIE" 201 "{\"eventId\":\"$EVENT_ID\",\"signature\":\"$TICKET_SIGNATURE_ONE\"}"
expect "check-in valid" POST "/tickets/$TICKET_CODE_ONE/check-in" "$STAFF_COOKIE" 201 "{\"eventId\":\"$TEST_EVENT_ID\",\"signature\":\"$TICKET_SIGNATURE_ONE\"}"
expect "check-in duplicate" POST "/tickets/$TICKET_CODE_ONE/check-in" "$STAFF_COOKIE" 201 "{\"eventId\":\"$TEST_EVENT_ID\",\"signature\":\"$TICKET_SIGNATURE_ONE\"}"
EXPIRED_END_DATE="$(date -u -d '-1 hour' '+%Y-%m-%dT%H:%M:%S.000Z')"
expect "organizer expire event for check-in test" PATCH "/organizer/events/$TEST_EVENT_ID" "$ORGANIZER_COOKIE" 200 "{\"endDate\":\"$EXPIRED_END_DATE\"}"
expect "check-in expired ticket" POST "/tickets/$TICKET_CODE_TWO/check-in" "$ORGANIZER_COOKIE" 201 "{\"eventId\":\"$TEST_EVENT_ID\",\"signature\":\"$TICKET_SIGNATURE_TWO\"}"

printf '\nSUMMARY|passed=%s|failed=%s|payment_status=%s|before_total=%s|after_search_count=%s\n' "$PASS_COUNT" "$FAIL_COUNT" "$PAYMENT_STATUS" "$BEFORE_TOTAL" "$AFTER_TOTAL"
[[ "$FAIL_COUNT" -eq 0 ]]
