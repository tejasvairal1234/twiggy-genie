# Twiggy Genie

> **Your cravings. Your AI. Your rules.**

**Twiggy Genie** is a full-stack AI-powered food ordering platform built **100% in JavaScript** (React JSX on the frontend, Node.js ES Modules on the backend & MCP server, zero TypeScript). Users can browse 120 restaurants and 3,000 dishes, order via natural language with an AI concierge backed by real remote MCP tools, preview itemized bills, confirm purchases securely, and track deliveries live over Server-Sent Events (SSE).

---

## Table of Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Environment Variables](#environment-variables)
- [Installation & Setup](#installation--setup)
- [Running the Application](#running-the-application)
- [Dataset Integration (`twiggy_genie_v1`)](#dataset-integration-twiggy_genie_v1)
- [REST API Endpoints](#rest-api-endpoints)
- [Remote MCP Server (`/mcp`)](#remote-mcp-server-mcp)
- [Obtaining an Evaluation Token](#obtaining-an-evaluation-token)
- [MCP Inspector & Client Setup](#mcp-inspector--client-setup)
- [Testing & Evaluation](#testing--evaluation)
- [Architecture](#architecture)

---

## Features

- **Premium 3D Food UI & Dual Theme**:
  - Default **Cream White (`#FFFBF5`) + Vibrant Orange (`#FF6B35`)** design with **Poppins + Inter** typography, rounded soft-shadow cards, scroll parallax, and a page-aware 60fps canvas + 3D floating food animation background ([AmbientBackground.jsx](file:///E:/Project/twiggy-genie/frontend/src/components/AmbientBackground.jsx)).
  - One-click **Dark / Cream Theme** toggle in the header ([Navbar.jsx](file:///E:/Project/twiggy-genie/frontend/src/components/Navbar.jsx), [useThemeStore.js](file:///E:/Project/twiggy-genie/frontend/src/store/useThemeStore.js)) switching cleanly to Dark Navy (`#0D1117`).
  - Responsive pages across desktop and mobile: Landing, Auth, Dashboard (with Recharts spend insights, daily offers, favorites, previous orders), Restaurant Discovery, Restaurant Menu Details, Genie AI Chat, Live Cart Drawer, Live Order Tracking, and read-only Profile with **Edit Profile** mode.
- **Genie AI Concierge (`/genie`)**:
  - Multi-turn conversational ordering with SSE streaming (`POST /api/chat/stream`), visible MCP tool execution traces, dish recommendation cards, inline bill preview, and explicit order confirmation.
  - Configurable AI provider via environment variables (`gemini`, `groq`, `openrouter`, `openai`) calling real remote MCP tools through `@modelcontextprotocol/sdk/client`.
- **Hard-Coded Backend & Agent Guardrails**:
  - **Diet Enforcement**: Strictly enforces `veg`, `jain`, `egg`, and `nonveg` preferences at the commerce & MCP layers.
  - **Fail-Closed Allergen Shield**: Blocks dishes containing declared or unknown allergens (`peanut`, `tree_nut`, `dairy`, `gluten`, `soy`, `egg`, `shellfish`).
  - **Budget & High-Value Safeguards**: Requires explicit secondary confirmation for orders exceeding ₹2,000.
  - **Prompt Injection Defense**: Sanitizes and isolates merchant descriptions (`untrusted_description`) and enforces code-level confirmation and delivery-address checks.
  - **Closed Kitchens & Replay Protection**: Rejects orders from closed restaurants and uses cryptographic single-use `confirmationId` tokens bound to `(userId, cartId, cartVersion)` with atomic `findOneAndUpdate` consumption.
- **Live Order Lifecycle Simulator**:
  - Automatically progresses orders through `PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED` (or `CANCELLED` while early) and streams live updates via SSE (`/api/orders/:id/stream`).

---

## Screenshots

Save your captured browser screenshots into `docs/screenshots/` using the filenames below to preview every application page directly in this README:

| Page | Route | Preview |
| :--- | :--- | :--- |
| **Landing Page (Cream Theme)** | `/` | ![Landing Page Cream](docs/screenshots/landing-cream.png) |
| **Landing Page (Dark Theme)** | `/` | ![Landing Page Dark](docs/screenshots/landing-dark.png) |
| **Sign Up & Login** | `/signup`, `/login` | ![Authentication](docs/screenshots/auth.png) |
| **User Dashboard** | `/dashboard` | ![User Dashboard](docs/screenshots/dashboard.png) |
| **Restaurant Discovery** | `/restaurants` | ![Restaurant Discovery](docs/screenshots/restaurants.png) |
| **Restaurant Menu Details** | `/restaurants/:id` | ![Restaurant Menu](docs/screenshots/restaurant-detail.png) |
| **Genie AI Chat & Tool Trace** | `/genie` | ![Genie AI Chat](docs/screenshots/genie-chat.png) |
| **Live Cart Drawer** | Global Drawer | ![Live Cart Drawer](docs/screenshots/cart-drawer.png) |
| **Live Order Tracking (SSE)** | `/orders/:id` | ![Order Tracking](docs/screenshots/order-tracking.png) |
| **Profile & Guardrails** | `/profile` | ![Profile Page](docs/screenshots/profile.png) |

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, JavaScript (ES6+), JSX, Tailwind CSS v4, Framer Motion, Lucide React, React Router v7, TanStack Query, Zustand, Recharts, Zod |
| **Backend** | Node.js, Express, JavaScript (ES Modules), Official MongoDB Native Driver (`mongodb`), Zod, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, Morgan |
| **MCP & AI** | `@modelcontextprotocol/sdk` (`McpServer`, `StreamableHTTPServerTransport`, `Client`), `@google/genai` (Gemini), `openai` SDK (OpenAI / Groq / OpenRouter) |
| **Database** | MongoDB with separated `$jsonSchema` validators (`src/schemas/`) and native models (`src/models/`) |

---

## Project Structure

```text
twiggy-genie/
├── twiggy_genie_v1/           # Dataset: 120 restaurants, 3,000 dishes (JSON/CSV), 40 intents
├── backend/
│   ├── src/
│   │   ├── config/            # env.js (Zod config), db.js (MongoDB singleton & ObjectId helpers)
│   │   ├── schemas/           # Collection $jsonSchema validators, defaults & index definitions
│   │   ├── models/            # MongoDB native driver CRUD & atomic query models
│   │   ├── services/          # auth, restaurant, cart, order, guardrails, simulator, sse, seed, datasetParser
│   │   ├── middleware/        # JWT auth, Zod request validation, errorHandler
│   │   ├── routes/            # auth, eval, restaurant, cart, order, chat Express routers
│   │   ├── mcp/               # Remote Streamable HTTP MCP server (/mcp) with 8 tools
│   │   ├── agent/             # Genie agent loop, MCP client, Gemini/Groq/OpenRouter/OpenAI adapters
│   │   └── scripts/           # seed.js, eval.js, startMongo.js
│   └── tests/                 # Node test runner suite (unit & HTTP tests)
├── frontend/
│   └── src/
│       ├── components/        # AmbientBackground, Navbar, CartDrawer, RestaurantCard, DishCard, ToastContainer, etc.
│       ├── pages/             # Landing, Login, Signup, Dashboard, Restaurants, RestaurantDetail, GenieChat, Orders, OrderTracking, Profile
│       ├── store/             # Zustand stores (useAuthStore, useCartStore, useToastStore, useThemeStore)
│       └── lib/               # API & SSE streaming client
├── docker-compose.yml
├── ARCHITECTURE.md
└── README.md
```

---

## Environment Variables

Copy `.env.example` to `backend/.env` (and optionally `frontend/.env`):

```env
MONGODB_URI=mongodb://127.0.0.1:27017
DB_NAME=twiggy_genie
JWT_SECRET=change-this-super-secret-jwt-key-min-32-chars

# Configure one or more AI providers
AI_PROVIDER=gemini
AI_MODEL=gemini-2.5-flash
GEMINI_API_KEY=
GROQ_API_KEY=
OPENROUTER_API_KEY=
OPENAI_API_KEY=

# Service Ports & URLs
API_PORT=5000
MCP_PORT=5001
FRONTEND_URL=http://localhost:5173
BACKEND_URL=http://localhost:5000
MCP_SERVER_URL=http://localhost:5001/mcp
ORDER_SIMULATOR_STEP_MS=4000
```

---

## Installation & Setup

### Option A: Local Node.js + MongoDB

1. **Install dependencies**:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
2. **Start MongoDB**:
   - Ensure MongoDB is running on `127.0.0.1:27017`, or launch a local instance with:
     ```bash
     cd backend
     npm run db:local
     ```
   - Collection `$jsonSchema` validators and indexes are applied safely on startup without dropping existing collections.

### Option B: Docker Compose

```bash
docker compose up --build -d
```

---

## Running the Application

1. **Start Backend (REST API on `:5000` + MCP Server on `:5001`)**:
   ```bash
   cd backend
   npm run dev
   ```
   Or run the services individually:
   ```bash
   npm run start:api   # REST API on API_PORT (5000)
   npm run start:mcp   # MCP Server on MCP_PORT (5001) at /mcp
   ```
2. **Start Frontend (`:5173`)**:
   ```bash
   cd frontend
   npm run dev
   ```
3. Open **http://localhost:5173** in your browser.
   - **Seeded Demo Account**: `demo@twiggygenie.ai` / `GenieDemo123!` (or click **"Use Seeded Demo Account"** on `/login`).

---

## Dataset Integration (`twiggy_genie_v1`)

The backend parses and validates both CSV and JSON files from `twiggy_genie_v1/` (`120` restaurants `R001`–`R120` and `3,000` dishes `D0001`–`D3000`).

- **Automatic Seeding**: When the backend starts, `seedTwiggyGenieDataset()` checks collection counts and automatically seeds missing restaurant/dish records without modifying existing users, carts, or orders.
- **Manual Force Seed**:
  ```bash
  cd backend
  npm run seed
  ```

---

## REST API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | API health & active AI provider |
| `POST` | `/api/auth/signup` | Public | Register user with diet, allergens, city & budget |
| `POST` | `/api/auth/login` | Public | Login and receive JWT |
| `GET` | `/api/auth/me` | Bearer | Get authenticated user profile |
| `PATCH` | `/api/auth/me` | Bearer | Update profile & dietary/allergen preferences |
| `GET` | `/api/auth/favorites` | Bearer | List user's favorite restaurants |
| `POST` | `/api/auth/favorites/:restaurantId` | Bearer | Toggle favorite restaurant |
| `POST` | `/api/eval/token` | Public | Create isolated eval user & return Bearer JWT |
| `GET` | `/api/restaurants` | Optional | Search/filter restaurants by city, cuisine, veg, Jain, price, rating, ETA |
| `GET` | `/api/restaurants/trending/dishes` | Optional | Top-rated safe dishes |
| `GET` | `/api/restaurants/:id` | Optional | Restaurant details & delivery ETA |
| `GET` | `/api/restaurants/:id/menu` | Optional | Restaurant menu items & categories |
| `GET` | `/api/cart` | Bearer | Get current user's cart & calculated bill |
| `POST` | `/api/cart/items` | Bearer | Add dish to cart (enforces open/diet/allergen guardrails) |
| `PATCH` | `/api/cart/items/:id` | Bearer | Update cart item quantity |
| `DELETE` | `/api/cart/items/:id` | Bearer | Remove cart item |
| `DELETE` | `/api/cart` | Bearer | Clear cart |
| `POST` | `/api/orders/preview` | Bearer | Generate itemized preview & cryptographic `confirmationId` |
| `POST` | `/api/orders/confirm` | Bearer | Confirm & atomically place order |
| `GET` | `/api/orders` | Bearer | List user's orders |
| `GET` | `/api/orders/:id` | Bearer | Get order details |
| `POST` | `/api/orders/:id/cancel` | Bearer | Cancel order (`PLACED` / `ACCEPTED` only) |
| `GET` | `/api/orders/:id/stream` | Bearer/Query | SSE live order status updates |
| `GET` | `/api/chat/conversations` | Bearer | List user's Genie conversations |
| `GET` | `/api/chat/conversations/:id` | Bearer | Get conversation history |
| `POST` | `/api/chat/message` | Bearer | Send Genie chat message (JSON) |
| `POST` | `/api/chat/stream` | Bearer | Send Genie chat message (SSE stream) |

---

## Remote MCP Server (`/mcp`)

Served at `http://localhost:5001/mcp` using `StreamableHTTPServerTransport` with per-user Bearer JWT authentication and Zod input/output schemas:

1. `search_restaurants` — Filter kitchens by cuisine, veg, Jain-friendly, max price, min rating, ETA, and city.
2. `get_menu` — Inspect menu items, prices, spice levels, allergens, and per-user eligibility.
3. `add_to_cart` — Add dishes with server-side open/diet/allergen guardrails.
4. `view_cart` — View itemized cart, GST taxes, delivery fee, and total.
5. `preview_order` — Generate a short-lived `confirmation_id` bound to cart version.
6. `place_order` — Atomically consume `confirmation_id` and place the order.
7. `track_order` — Check live order status, timeline, and delivery ETA.
8. `cancel_order` — Cancel an eligible active order.

---

## Obtaining an Evaluation Token

```bash
curl -X POST http://localhost:5000/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{"diet":"veg","allergens":["peanuts"],"city":"Pune","budget":500}'
```

Response:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

---

## MCP Inspector & Client Setup

### MCP Inspector

1. Start the backend (`cd backend && npm run dev` or `npm run start:mcp`).
2. Launch Inspector:
   ```bash
   npx @modelcontextprotocol/inspector
   ```
3. Select **Streamable HTTP** transport, URL `http://localhost:5001/mcp`, and set header:
   ```text
   Authorization: Bearer <YOUR_JWT_TOKEN>
   ```

### Claude Desktop / Cursor

```json
{
  "mcpServers": {
    "twiggy-genie": {
      "url": "http://localhost:5001/mcp",
      "headers": {
        "Authorization": "Bearer <YOUR_JWT_TOKEN>"
      }
    }
  }
}
```

Or via `mcp-remote`:
```json
{
  "mcpServers": {
    "twiggy-genie": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "http://localhost:5001/mcp",
        "--header",
        "Authorization: Bearer <YOUR_JWT_TOKEN>"
      ]
    }
  }
}
```

---

## Testing & Evaluation

- **Backend Unit & HTTP Tests**:
  ```bash
  cd backend
  npm test
  ```
- **Frontend Production Build**:
  ```bash
  cd frontend
  npm run build
  ```
- **Automated End-to-End Intent Evaluation (25–40 intents)**:
  Requires a running MongoDB instance and an active AI provider API key in `backend/.env`:
  ```bash
  cd backend
  npm run eval
  # Or specify count up to 40:
  node src/scripts/eval.js 40
  ```
  Generates `eval-report.json` at the project root with pass/fail rates, diet/allergen/budget/confirmation/injection violation counts, average tool calls, latency, and estimated model cost.

### Current Verification Status

- **Backend Tests (`cd backend && npm test`)**: **15/15** passed (MongoDB schemas & ObjectId helpers, dataset CSV+JSON validation of 120 restaurants & 3,000 dishes, diet/allergen/budget/closed-restaurant/injection guardrails, MCP 8-tool registration, Gemini schema sanitization & Bearer 401 enforcement, REST auth/validation/error mapping, chat schema validation, and order transitions).
- **Frontend Build (`cd frontend && npm run build`)**: **Passed** (`vite build` transformed 2,500 modules).
- **Live LLM Evaluation (`npm run eval`)**: Not run inside this sandbox because MongoDB binary execution is blocked by the sandbox Application Control policy and no external LLM API keys are configured here. Run locally with MongoDB and an API key in `backend/.env` to produce `eval-report.json`.

---

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for system diagrams, authentication isolation, MCP execution flow, replay-proof confirmation mechanics, hard-coded guardrails, and MongoDB collection design.
