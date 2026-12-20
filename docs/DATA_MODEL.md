# Data Model — Single-Table DynamoDB (`crochet-studio-dev`)

> **Status:** Design complete; **NOT DEPLOYED / NOT VERIFIED IN AWS**.
> Money invariant: ALL monetary amounts are stored as **integer minor units (paise)**, currency `INR`. Floating-point numbers are never stored for money.

## Table Configuration (`backend/template.yaml`)

- **Table name:** `crochet-studio-${Stage}` (dev stack: `crochet-studio-dev`)
- **Billing mode:** `PAY_PER_REQUEST` (on-demand)
- **Primary Key:** `PK` (String), `SK` (String)
- **GSI1:** `GSI1PK` (String), `GSI1SK` (String), Projection: `ALL`
- **GSI2:** `GSI2PK` (String), `GSI2SK` (String), Projection: `ALL`
- **TTL Attribute:** `ttl` (Unix epoch seconds — used for rate-limit buckets, ephemeral notifications, and draft cleanup)
- **Encryption & Recovery:** SSE enabled, Point-in-Time Recovery (PITR) enabled

## Complete Access Patterns & Single-Table Key Design

| Entity | PK | SK | GSI1PK | GSI1SK | GSI2PK | GSI2SK | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **User Profile** | `USER#<sub>` | `PROFILE` | `USERS` | `<createdAt>#<sub>` | — | — | `sub` from verified Cognito JWT only; conditional write `attribute_not_exists(PK)` on create |
| **Project** | `USER#<sub>` | `PROJECT#<projectId>` | `USER#<sub>#PROJECTS` | `<updatedAt>#<projectId>` | — | — | Cursor pagination via `ExclusiveStartKey` (base64 encoded JSON) |
| **AI Design** | `USER#<sub>` | `DESIGN#<designId>` | `USER#<sub>#DESIGNS` | `<createdAt>#<designId>` | — | — | S3 image key stored under `designs/<sub>/<designId>` |
| **Pattern** | `USER#<sub>` | `PATTERN#<patternId>` | `PATTERNS#PUBLIC` | `<updatedAt>#<patternId>` | `PATTERN#DIFFICULTY#<diff>` | `<updatedAt>#<patternId>` | Public patterns only projected to `GSI1`/`GSI2` |
| **Vendor / Store** | `VENDOR#<vendorId>` | `PROFILE` | `VENDORS#ACTIVE` | `<city>#<vendorId>` | `USER#<sub>#VENDOR` | `<vendorId>` | Seller ownership checked against Cognito `sub` & `seller` group |
| **Product Listing** | `VENDOR#<vendorId>` | `PRODUCT#<productId>` | `PRODUCTS#<category>` | `<pricePaise>#<productId>` | `PRODUCTS#ACTIVE` | `<updatedAt>#<productId>` | `pricePaise` integer minor units (INR) |
| **Order** | `ORDER#<orderId>` | `META` | `BUYER#<buyerSub>` | `<createdAt>#<orderId>` | `VENDOR#<vendorId>` | `<status>#<createdAt>` | Transactional stock decrement with `stock >= :qty` condition |
| **Order Status History** | `ORDER#<orderId>` | `STATUS#<isoTs>#<seq>` | — | — | — | — | Immutable append-only audit log (`attribute_not_exists(SK)`) |
| **Gift Details** | `ORDER#<orderId>` | `GIFT` | `VENDOR#<vendorId>#GIFTS` | `<giftPrepStatus>#<createdAt>` | — | — | `giftWrappingPrice` integer paise; `recipientAddress`/`recipientContact` **never** projected to list endpoints or logs |
| **Conversation** | `CONV#<conversationId>` | `META` | `USER#<sub>#CONVS` | `<lastMessageAt>#<conversationId>` | `ORDER#<orderId>#CONV` | `META` | Access strictly limited to customer, order seller, and `support` group; **10s polling in v1** |
| **Message** | `CONV#<conversationId>` | `MSG#<isoTs>#<msgId>` | — | — | — | — | Cursor paginated newest-first; read receipts & unread counts stored on `META`; rate-limited per user |
| **Attachment** | `OWNER#<sub>` | `ATT#<attachmentId>` | `ATTACH#<entityType>#<entityId>` | `<createdAt>#<attachmentId>` | — | — | Private S3 object key; allowlist `jpeg`/`png`/`webp`, max `5 MB`, EXIF stripped, presigned GET only |
| **Notification** | `USER#<sub>` | `NOTIF#<isoTs>#<notifId>` | `USER#<sub>#UNREAD` | `<isoTs>#<notifId>` | — | — | In-app notifications always (`new_order`, `wrapping_decision`, `new_message`, `status_change`); `ttl` = 90 days. SES email only if verified sender & out of sandbox |
| **Learning Progress** | `USER#<sub>` | `LEARN#<stitchCode>` | — | — | — | — | Upserted with optimistic concurrency (`version` attribute) |
| **Rate Limit Bucket** | `RATELIMIT#<sub>#<op>` | `WIN#<windowStartEpoch>` | — | — | — | — | Atomic `ADD count :one` with conditional check `count <= :max`; `ttl` = window end + 60s |

## Pagination & Conditional Writes

- **Cursor Pagination:** All list endpoints accept `?limit=<1..50>&cursor=<base64>` and return `{ items, nextCursor }`. Cursors encode DynamoDB `LastEvaluatedKey` as URL-safe base64 JSON and are validated before passing as `ExclusiveStartKey`.
- **Conditional Writes:**
  - Create user profile: `ConditionExpression: 'attribute_not_exists(PK)'`
  - Optimistic updates on projects/patterns: `ConditionExpression: 'updatedAt = :expectedUpdatedAt'`
  - Order status transitions: `ConditionExpression: '#status = :expectedStatus'`
  - Stock decrement: `ConditionExpression: 'stock >= :qty AND active = :true'`
- **Cross-User Isolation:** Every single-user query prefixes `PK = USER#<sub>` using the **verified JWT `sub`** claim — never a caller-supplied `userId`.

## Rate Limiting & Optional AWS WAF

- **Baseline (included in `backend/template.yaml`):** API Gateway HTTP API stage throttling (`ThrottlingRateLimit: 25`, `ThrottlingBurstLimit: 50`) + DynamoDB per-user atomic rate-limit counters (`backend/src/lib/rateLimit.ts`) for expensive AI / upload endpoints.
- **Optional AWS WAF (not provisioned by default):** AWS WAFv2 is **omitted** from the dev stack to avoid fixed monthly charges (typically ~\$5/month per Web ACL + ~\$1/month per rule + request fees in AWS). Add WAFv2 in front of CloudFront/API Gateway when moving to production with public traffic.
