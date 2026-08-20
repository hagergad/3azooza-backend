# 3AZOZA Backend

Standalone REST API for the 3AZOZA handmade store. **Not connected to the
React frontend yet** — this is a separate Node.js project you run on its
own and test with Postman first, per the requirements.

Stack: Node.js + Express + MongoDB (Atlas) + Mongoose. Clean MVC layout,
JavaScript only, no TypeScript.

## Project structure

```
3azoza-backend/
├── server.js                  # entry point (loads .env, connects DB, starts server)
├── src/
│   ├── app.js                 # Express app: middleware + route mounting
│   ├── config/
│   │   └── db.js              # Mongoose/MongoDB Atlas connection
│   ├── models/
│   │   ├── Product.js         # Product schema (name, category, price, ...)
│   │   └── Admin.js           # Admin schema (email/password, bcrypt hashing)
│   ├── controllers/
│   │   ├── productController.js  # CRUD logic for /api/products
│   │   └── authController.js     # login + "who am I" logic
│   ├── routes/
│   │   ├── productRoutes.js   # /api/products/*
│   │   └── authRoutes.js      # /api/auth/*
│   ├── middleware/
│   │   ├── authMiddleware.js  # JWT verification ("protect")
│   │   ├── asyncHandler.js    # avoids repetitive try/catch in controllers
│   │   ├── notFound.js        # 404 handler
│   │   └── errorHandler.js    # central error handler -> JSON + status codes
│   ├── utils/
│   │   └── generateToken.js   # signs JWTs
│   └── seed/
│       ├── data/products.json     # copy of the frontend's product data
│       ├── seedProducts.js        # imports products.json into MongoDB
│       └── createAdmin.js         # creates the one admin account
├── .env.example                # copy to .env and fill in real values
├── 3azoza-backend.postman_collection.json  # import into Postman to test
└── package.json
```

## 1. Install

```bash
cd 3azoza-backend
npm install
```

## 2. Configure environment

```bash
cp .env.example .env
```

Then edit `.env`:

- `MONGO_URI` — your MongoDB Atlas connection string, **including the
  database name** `3azoza` at the end, e.g.
  `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/3azoza?retryWrites=true&w=majority`
- `JWT_SECRET` — a long random string. Generate one with:
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- `PORT` — defaults to `5000` if not set.
- `CORS_ORIGIN` — your frontend's URL (e.g. `http://localhost:5173`), comma-separated if more than one.
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` — only used once by the
  `create-admin` script below.

**Never commit `.env`** — it's already in `.gitignore`.

## 3. Create the admin account

There is no public registration endpoint by design (per the
requirements: "No customer login or registration"). The one admin
account is created via script, from the values in `.env`:

```bash
npm run create-admin
```

## 4. Seed the product catalog

Imports `src/seed/data/products.json` (a copy of your existing frontend
data — 40 products) into the `3azoza` database:

```bash
npm run seed
```

- Run again after clearing: `npm run seed:destroy` then `npm run seed`
- Or force a re-seed in one step: `npm run seed -- --force`

> **Note on images:** `images[]` are stored as-is from the frontend data
> (local paths like `/images/products/5.jfif`) — per the requirements,
> these stay as plain strings/URLs for now. Swap in real Cloudinary URLs
> later; no schema change needed since `images` is just `[String]`.

## 5. Run the server

```bash
npm run dev     # with nodemon (auto-restart on changes)
# or
npm start       # plain node
```

You should see:
```
MongoDB connected: <cluster-host>/3azoza
3AZOZA backend running on http://localhost:5000
```

## 6. Test with Postman

Import `3azoza-backend.postman_collection.json` into Postman. It includes
a `baseUrl` variable (defaults to `http://localhost:5000`) and
auto-saves the JWT `token` and a `productId` as you run requests, so you
can run them in order without copy-pasting values:

1. **Health** → `GET /api/health` — confirms the server is up.
2. **Auth → Login** — logs in with the admin credentials from `.env`
   and saves the returned token automatically.
3. **Products → List/Get** — public, no token needed.
4. **Products → Create/Update/Delete** — needs the saved token
   (sent automatically as `Authorization: Bearer {{token}}`).

## API Reference

All responses are JSON in the shape `{ success, data, ... }` on success,
or `{ success: false, message }` on error, with an appropriate HTTP
status code (`400` validation, `401` auth, `404` not found, `500`
server error).

### Auth

| Method | Route             | Access  | Body                        |
|--------|-------------------|---------|------------------------------|
| POST   | `/api/auth/login` | Public  | `{ email, password }`        |
| GET    | `/api/auth/me`    | Admin   | —                             |

### Products

| Method | Route                 | Access  | Notes |
|--------|-----------------------|---------|-------|
| GET    | `/api/products`       | Public  | Query: `category`, `isBestSeller`, `isNew`, `search`, `sort` (`price_asc`\|`price_desc`\|`rating`\|`newest`), `page`, `limit` |
| GET    | `/api/products/:id`   | Public  | `:id` is the MongoDB `_id` |
| POST   | `/api/products`       | Admin   | Body: see Product model below |
| PUT    | `/api/products/:id`   | Admin   | Partial updates supported |
| DELETE | `/api/products/:id`   | Admin   | — |

**Product model fields** (as requested): `name`, `category`, `price`,
`description`, `material`, `weight`, `rating`, `stock`, `isBestSeller`,
`isNew`, `images[]`.

> One addition beyond the requested list: `slug` is auto-generated from
> `name` (e.g. "Classic Crochet Teddy Bear" → `classic-crochet-teddy-bear`)
> so product URLs stay compatible with the frontend's existing
> `/product/:slug` routes. You can ignore it if you don't need it.

**Admin auth:** send `Authorization: Bearer <token>` (from `/api/auth/login`)
on `POST`/`PUT`/`DELETE` product requests. Missing/invalid/expired tokens
return `401`.

## A note on the `isNew` field

`isNew` is normally a built-in Mongoose property (tracks whether a
document has been saved yet). The requested schema also needed a
business field called `isNew`, so there's a name collision. This was
tested end-to-end (create/read/update/delete all verified working
correctly) and Mongoose explicitly supports this pattern — the built-in
warning is suppressed in the schema with a comment explaining why. If
this ever causes an issue down the line, rename the field (e.g. to
`isNewArrival`) in `src/models/Product.js` and update `products.json`
mapping in `seedProducts.js` accordingly.

## What's intentionally NOT here yet

- Not connected to the React frontend (per the request — this is a
  standalone backend for now).
- No Cloudinary integration yet — `images[]` are plain strings.
- No customer accounts/registration — admin-only auth, as requested.
- No automated test suite file is included, but the API was verified
  with a full mocked end-to-end pass (login, CRUD, auth guards,
  validation errors, 404s) covering every route before delivery.
