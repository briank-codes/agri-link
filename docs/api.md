# Agri-Connect API reference

Generated from the backend code (controllers, DTOs, services). If a detail is missing here, it was not in the code. Check the controller before guessing.

## Basics

- **Base URL (dev):** `http://localhost:4000`
- **CORS:** allows only `FRONTEND_URL`, default `http://localhost:3000`
- **Content type:** JSON, `Content-Type: application/json`
- **Auth:** `Authorization: Bearer <accessToken>`. Get the token from `POST /auth/login` or `POST /auth/register`.
- **Roles:** `FARMER`, `BUYER`, `AGROVET`, `ADMIN`. ADMIN cannot be registered publicly. The only admin comes from the seed.
- **Deactivated users:** a token stops working (401) as soon as the account is deactivated, because the JWT strategy re-checks `isActive` on every request.

### Validation
A global `ValidationPipe` runs with `whitelist`, `transform` and `forbidNonWhitelisted`. **Sending a field that is not in the DTO returns 400**, so send only the documented fields. Query params are converted to numbers where the DTO says so.

### Error shape (NestJS default)
```json
{ "message": "You cannot deactivate your own account", "error": "Forbidden", "statusCode": 403 }
```
For validation errors `message` is an **array of strings**. Handle both a string and an array.

Common codes: `400` validation or business rule, `401` missing/invalid token or deactivated user, `403` wrong role or not your resource, `404` not found, `409` order was just updated by someone else.

### Pagination
List endpoints that paginate return:
```json
{ "data": [ ... ], "meta": { "total": 42, "page": 1, "limit": 12, "totalPages": 4 } }
```
Query params: `page` (min 1) and `limit` (default and max vary per endpoint, listed below).

### Money and quantities
Prisma `Decimal` values (prices, quantities, totals, amounts) are serialised as **strings**, for example `"price": "100"`. Convert them before doing maths in the UI. Money is KES.

### Enums
- `Role`: `FARMER | BUYER | AGROVET | ADMIN`
- `OrderType`: `PRODUCE_ORDER` (buyer to farmer) `| AGROVET_ORDER` (farmer to agrovet)
- `OrderStatus`: `PENDING | CONFIRMED | DELIVERED | REJECTED | CANCELLED`
- `Unit` (produce): `KG | BAG | CRATE | TONNE | LITRE | PIECE`
- `ExpenseCategory`: `SEED | FERTILIZER | PESTICIDE | LABOR | TRANSPORT | EQUIPMENT | WATER | OTHER`

---

## App

| Method | Path | Auth | Returns |
|---|---|---|---|
| GET | `/` | public | `"Hello World!"` |
| GET | `/health` | public | `{ "status": "ok", "db": "connected" }` |

---

## Auth (`/auth`)

### POST `/auth/register`, public
Body:

| Field | Type | Rules |
|---|---|---|
| `email` | string | valid email, trimmed and lower-cased |
| `password` | string | min 8 characters |
| `fullName` | string | min 2 |
| `phone` | string, optional | Kenyan number, `^(\+254\|0)[17]\d{8}$` |
| `role` | string | one of `FARMER`, `BUYER`, `AGROVET` |
| `county` | string | **required for FARMER and AGROVET**, min 2 |
| `location` | string, optional | |
| `shopName` | string | **required for AGROVET**, min 2 |
| `businessName` | string, optional | BUYER only |

Returns `{ user, accessToken }`. `user` has `id, email, phone, fullName, role, isVerified, createdAt`.

### POST `/auth/login`, public, returns 200
Body: `{ email, password }`. Returns `{ user, accessToken }`. A wrong password, or an inactive account, gives 401.

### POST `/auth/forgot-password`, public, returns 200
Body: `{ email }`. **Always** returns `{ "message": "If that email is registered, a reset link has been sent" }`, whether or not the account exists, so the response never reveals which emails are registered. For an active account an email with a single-use link goes out: `<FRONTEND_URL>/reset-password?token=<token>`, valid for 30 minutes. With no `SMTP_HOST` configured (dev), the link is printed in the backend console instead. Limited to 5 requests per minute per IP (then 429).

### POST `/auth/reset-password`, public, returns 200
Body: `{ token, password }` (password min 8 characters). Returns `{ "message": "Password has been reset" }`. An unknown, used or expired token returns 400 `Invalid or expired reset link`. A token works once. Existing logged-in sessions are **not** invalidated (JWTs stay valid until they expire). Limited to 5 requests per minute per IP.

### GET `/auth/me`, any logged-in user
Returns the user (`id, email, phone, fullName, role, isVerified, createdAt`) plus `farmerProfile`, `buyerProfile`, `agrovetProfile` (the one matching the role is filled, the others are `null`).

---

## Produce (`/produce`)

All routes need a token. Responses include `farmer: { id, fullName, isVerified }`.

| Method | Path | Role | Notes |
|---|---|---|---|
| POST | `/produce` | FARMER | create listing |
| GET | `/produce` | any | marketplace list, paginated |
| GET | `/produce/my-produce` | FARMER | own listings, including unavailable ones |
| GET | `/produce/:id` | any | one listing |
| PUT | `/produce/:id` | FARMER | owner only |
| DELETE | `/produce/:id` | FARMER | owner only |

**Create body**

| Field | Type | Rules |
|---|---|---|
| `cropType` | string | min 2, trimmed |
| `quantity` | number | > 0, max 2 decimals |
| `unit` | `Unit`, optional | defaults to `KG` |
| `price` | number | > 0, max 2 decimals, KES per unit |
| `location` | string | min 2 |
| `county` | string | must be a valid Kenyan county (normalised first) |
| `imageUrl` | string, optional | URL |
| `description` | string, optional | max 500 |

**Update body (PUT):** every field from create, all optional, plus `isAvailable: boolean`.

**List query:** `page`, `limit` (default 12, max 50), `search` (matches crop, county, location, description), `crop`, `county`, `minPrice`, `maxPrice`, `sort` = `newest | price_asc | price_desc`.

**Delete returns** `{ "deleted": true }`, or `{ "deleted": false, "archived": true, "message": "..." }` when the listing has past orders (it is hidden from the marketplace instead).

---

## Agrovet products (`/agrovet-products`)

All routes need a token. Responses include the agrovet's details with `agrovetProfile { shopName, county }`.

| Method | Path | Role | Notes |
|---|---|---|---|
| POST | `/agrovet-products` | AGROVET | create |
| GET | `/agrovet-products` | any | marketplace: only `isAvailable` products with `stock > 0` |
| GET | `/agrovet-products/mine` | AGROVET | own products, any stock |
| PUT | `/agrovet-products/:id` | AGROVET | owner only |
| DELETE | `/agrovet-products/:id` | AGROVET | owner only |

There is **no** `GET /agrovet-products/:id`.

**Create body**

| Field | Type | Rules |
|---|---|---|
| `name` | string | min 2 |
| `category` | string, optional | |
| `unitLabel` | string | e.g. `"50kg bag"` |
| `price` | number | > 0, max 2 decimals |
| `stock` | integer | >= 0 |
| `imageUrl` | string, optional | URL |

**Update body (PUT):** all create fields optional, plus `isAvailable: boolean`.

**List query (`/` and `/mine`):** `page`, `limit` (default 12, max 50), `search`, `category`.

**Delete returns** `{ "deleted": true }` or `{ "deleted": false, "archived": true, "message": "..." }` (when it has past orders).

---

## Orders (`/orders`)

All routes need a token. Order shape:

```json
{
  "id": "…", "type": "AGROVET_ORDER", "status": "PENDING",
  "buyerId": "…", "sellerId": "…", "totalAmount": "200", "note": null,
  "createdAt": "…", "updatedAt": "…",
  "items": [{ "id": "…", "orderId": "…", "produceId": null, "agrovetProductId": "…",
              "itemName": "…", "quantity": "2", "unitPrice": "100", "subtotal": "200" }],
  "buyer":  { "id": "…", "fullName": "…", "phone": "…" },
  "seller": { "id": "…", "fullName": "…", "phone": "…" }
}
```
`totalAmount` is computed on the server from the current price. `itemName` and `unitPrice` are snapshots and do not change if the listing is edited later.

| Method | Path | Role | Notes |
|---|---|---|---|
| POST | `/orders` | **BUYER** | order produce |
| POST | `/orders/agrovet` | **FARMER** | order from an agrovet |
| GET | `/orders/placed` | any | orders I placed (I am the buyer) |
| GET | `/orders/received` | any | orders I received (I am the seller) |
| GET | `/orders/farmer` | FARMER | older route: same as received |
| GET | `/orders/buyer` | BUYER | older route: same as placed |
| GET | `/orders/:id` | any | only buyer, seller or ADMIN, otherwise 403 |
| PATCH | `/orders/:id/status` | buyer or seller | see transitions below |

**POST `/orders`** body: `{ produceId: string, quantity: number (>0, 2 decimals), note?: string (max 300) }`. Errors: 404 produce not found, 400 unavailable or not enough quantity.

**POST `/orders/agrovet`** body: `{ agrovetProductId: string, quantity: integer >= 1 }`. A decimal quantity is rejected with 400. Errors: 404 product not found, 400 unavailable or `Only N <unit> available`. Stock is **not** reduced at this point.

**List query (all list routes):** `page`, `limit` (default 10, max 50), `status` (`OrderStatus`). Response is `{ data, meta }`.

**PATCH `/orders/:id/status`** body: `{ status: OrderStatus }`. Allowed moves depend on who you are on that order (not on your role):

| You are | From | Allowed to |
|---|---|---|
| seller | `PENDING` | `CONFIRMED`, `REJECTED` |
| seller | `CONFIRMED` | `DELIVERED` |
| buyer | `PENDING` | `CANCELLED` |
| buyer | `CONFIRMED` | `DELIVERED` |

Anything else returns 400 `You cannot change an order from X to Y`. If you are neither party, 403.

**Stock on CONFIRMED:** confirming reduces the stock (produce `quantity`, or agrovet `stock`) in the same database transaction as the status change. If there is not enough left, it returns 400 `Not enough stock left for <item>` and the order **stays PENDING**. Two simultaneous updates: the loser gets 409.

Each status change creates a notification for the other party.

---

## Expenses (`/expenses`), all routes FARMER only

| Method | Path | Notes |
|---|---|---|
| POST | `/expenses` | create |
| GET | `/expenses` | own expenses, paginated |
| GET | `/expenses/summary` | profit and loss |
| PUT | `/expenses/:id` | owner only, all fields optional |
| DELETE | `/expenses/:id` | owner only, returns `{ "deleted": true }` |

**Create body**

| Field | Type | Rules |
|---|---|---|
| `category` | `ExpenseCategory` | |
| `amount` | number | > 0, max 2 decimals, KES |
| `description` | string, optional | max 200 |
| `season` | string | 3 to 40 chars, e.g. `"2026-long-rains"` |
| `incurredAt` | ISO date string, optional | defaults to now |

**List query:** `page`, `limit` (default 20, max 100), `season`, `category`.
**List response:** `{ data, meta, totalAmount }`. `totalAmount` is the sum of **all** matching rows, not just the current page.

**Summary query:** `from`, `to` (ISO dates, `to` is inclusive, both optional).
**Summary response:**
```json
{
  "period": { "from": null, "to": null },
  "totalRevenue": "0",
  "totalExpenses": "0",
  "agrovetSpend": "200",
  "profit": "-200",
  "status": "LOSS",
  "profitMarginPercent": null,
  "deliveredOrders": 0,
  "expensesByCategory": [{ "category": "SEED", "total": "…" }],
  "expensesBySeason": [{ "season": "…", "total": "…" }]
}
```
- `totalRevenue`: delivered **produce** orders where this farmer is the seller.
- `agrovetSpend`: delivered **agrovet** orders where this farmer is the buyer. It is subtracted from profit but is **not** inside `totalExpenses`, `expensesByCategory` or `expensesBySeason`. Show it as its own line, otherwise revenue minus expenses will not equal profit.
- `profit = totalRevenue - totalExpenses - agrovetSpend` (negative means a loss). `status` is `PROFIT | LOSS | BREAK_EVEN`.
- `profitMarginPercent` is `null` when revenue is 0.
- The date range filters orders by `updatedAt` (there is no delivered-date column yet).

---

## Notifications (`/notifications`), any logged-in user

| Method | Path | Returns |
|---|---|---|
| GET | `/notifications` | `{ unreadCount, data }` where `data` is the latest 50, newest first |
| PATCH | `/notifications/read-all` | `{ success: true, updated: <count> }` |
| PATCH | `/notifications/:id/read` | `{ success: true }`, or 404 if it is not yours |

Notification: `{ id, userId, title, body, isRead, createdAt }`.

---

## Admin (`/admin`), ADMIN only

| Method | Path | Notes |
|---|---|---|
| GET | `/admin/users` | paginated user list |
| PATCH | `/admin/users/:id/verify` | body `{ value: boolean }` sets `isVerified` |
| PATCH | `/admin/users/:id/active` | body `{ value: boolean }` sets `isActive` |
| GET | `/admin/orders` | paginated list of all orders |

**Users query:** `page`, `limit` (default 20, max 100), `role`, `isVerified` (`true`/`false`), `search` (email, name or phone, case-insensitive).
**User shape:** `id, email, phone, fullName, role, isVerified, isActive, createdAt, updatedAt, farmerProfile { county, location, farmSize, mainCrops }, buyerProfile { county, businessName }, agrovetProfile { shopName, county, location, licenseNo }`. The password is never returned.
**Orders query:** `page`, `limit` (default 20, max 100), `status`. Each order includes `items`, and `buyer` and `seller` as `{ id, fullName, email }`.

**Deactivation rules (403):** an admin cannot deactivate their own account, and admin accounts cannot be deactivated through this endpoint. A missing user returns 404.

---

## Things the frontend must handle

1. Convert Decimal strings to numbers before arithmetic or sorting.
2. Validation errors return `message` as an array. Other errors return a string.
3. On any 401, clear the token and send the user to login. This also covers deactivated accounts.
4. Show different order actions depending on whether the logged-in user is the buyer or the seller of that order, not on their role.
5. A CONFIRM can fail with 400 for stock. Show the message and refresh the order, because it stays PENDING.
6. Farmers use `/orders/placed` (agrovet orders they made) and `/orders/received` (produce orders from buyers). Buyers use `placed`. Agrovets use `received`.
7. The produce and agrovet marketplaces only show items that are available, and agrovet items only when stock > 0.
8. Do not send extra fields in a request body. They cause a 400.
