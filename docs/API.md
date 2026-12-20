# API Specification — Crochet Studio AI

Base URL (AWS): Output `HttpApiUrl` from stack `crochet-studio-dev` (not yet deployed).

Authentication: Cognito JWT authorizer (`Authorization: Bearer <id_token>`) configured on HTTP API Gateway. User identity is always derived from verified JWT claims.

## Implemented Handlers (NOT YET DEPLOYED IN AWS)

### `GET /health`

Public health check endpoint.

**Response `200 OK`:**
```json
{
  "status": "ok",
  "service": "crochet-studio-api",
  "phase": 1,
  "currency": "INR"
}
```

### `POST /patterns/validate`

Public stateless deterministic pattern validator (shared Zod + stitch topology engine).

### `POST /ai/generate-pattern` (Cognito JWT Required)

Protected by `CognitoJwtAuthorizer`. Derives caller identity strictly from verified JWT claims (`sub`, `custom:role`), validates body with `AiDesignRequestSchema`, and currently returns `503` until AWS Bedrock model access is deployed.

## Planned DynamoDB-Backed Endpoints (Pending AWS Deployment)

- `GET/POST /patterns`, `GET/PUT/DELETE /patterns/{id}`, `GET/POST/PATCH /projects`
- `GET /marketplace/listings`, `POST/GET/PATCH /seller/listings`, `POST/GET /orders`, `POST /orders/{id}/transition`, `GET/POST /orders/{id}/messages`
