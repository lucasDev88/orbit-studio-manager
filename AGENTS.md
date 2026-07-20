# AGENTS.md — Orbit Studio Manager

## Project

Discord-based sales, CRM, and production platform built with **Node.js 20+, TypeScript, Discord.js v14, MongoDB/Mongoose**.

Stack is currently stable — no pending framework upgrades.

## Commands

| Command | Action |
|---|---|
| `npm run dev` | Start dev with `tsx watch src/index.ts` |
| `npm run build` | `tsc` — compiles `src/` → `dist/` |
| `npm start` | `node dist/index.js` |

No linter, no test runner, no CI — `tests/` is empty with zero test dependencies.

## Required env vars

From `.env.example` — all required or app throws on startup:

`DISCORD_TOKEN`, `MONGO_URI`, `CLIENT_ID`, `GUILD_ID`, `TICKET_CATEGORY_ID`, `STAFF_ROLE_ID`, `TICKET_LOG_CHANNEL_ID`

`COMMAND_MODE=guild` (default) registers slash commands to a single guild; any other value = global.

## Architecture

```
src/index.ts → OrbitClient.start()
  └─ connectDatabase()               MongoDB via mongoose
  └─ EventLoader.load()              fast-glob auto‑discovers src/discord/events/**/*.ts
  └─ CommandLoader.load()            fast-glob auto‑discovers src/commands/**/*.ts
  └─ InteractionLoader.load()        hardcoded list (not file‑based)
  └─ ButtonLoader.load()             fast-glob src/interactions/buttons/**/*.ts
  └─ SelectMenuLoader.load()         fast-glob src/interactions/selectMenus/**/*.ts
  └─ CommandRegistrar.register()     pushes slash commands to Discord (guild or global)
  └─ client.login()                  Discord gateway connection
```

### Directory layout

- `src/app/` — Application core: Container, OrbitClient, UI framework (Router, StateManager, ViewManager, ComponentFactory), loaders, base classes
- `src/commands/` — Slash command definitions (`admin/`, `public/`)
- `src/domain/models/` — Mongoose schemas
- `src/domain/repositories/` — CRUD only, never business logic
- `src/domain/services/` — All business logic **Note: `src/app/services/` is empty**
- `src/discord/components/` — UI builders (embeds, buttons, select menus, modals) — no business logic
- `src/discord/events/` — Discord event listeners — delegate to services
- `src/discord/interactions/` — Interaction handlers for buttons, selectMenus, modals, commands, autocomplete
- `src/discord/services/` — Discord‑specific helpers (CommandRegistrar)
- `src/database/` — Config (dotenv), connection, utilities (Logger)

### Two interaction dispatch systems

**1. Orbit UI** (`customId` prefix `orbit:`):
- Admin panel views managed by Router / StateManager / ViewManager
- `Router.dispatch()` resolves the current `BaseView` and calls `handleAction()`
- Session identified by `userId:messageId`, short ID (`nanoid(6)`) embedded in customId
- Session TTL: 15 min, cleanup every 5 min

**2. Legacy handler** (direct `InteractionHandler` + inline `InteractionCreateEvent`):
- `InteractionHandler` holds a hardcoded array of `OrbitInteraction` instances, matched by customId or prefix
- `InteractionCreateEvent.ts` handles most interactions inline (big switch‑like structure) — `PanelSelectInteraction`, `BriefingSubmitInteraction`, `Ticket*` interactions, `ServiceSelectInteraction`, `ServiceModalInteraction`
- Loader‑based (`BaseButton`/`BaseSelectMenu` + `ButtonLoader`/`SelectMenuLoader`) handlers exist but are no longer used in the current event dispatch — treat as dead code

**Rule of thumb**: If it starts with `orbit:`, it goes through Router. Everything else goes through `InteractionHandler` or is handled inline.

### Dependency Injection

Static `Container` class in `src/app/container/Container.ts`:
```ts
Container.resolve(Service)       // auto‑new + caches singleton
Container.register(T, instance)  // pre‑register instance
Container.registerFactory(T, () => new T(dep))
```

OrbitClient manually instantiates services and registers them — all in one bootstrap method. Adding a new service requires: instantiate → register → (optionally) inject into views.

### Loader quirks

- `EventLoader` / `CommandLoader` use `Paths.ts` which switches `src/**/*.ts` ↔ `dist/**/*.js` based on whether `dist/` exists (dev vs prod detection via filesystem)
- `ButtonLoader` / `SelectMenuLoader` use hardcoded globs (`src/interactions/buttons/**/*.ts`, `src/interactions/selectMenus/**/*.ts`) — these point to `src/interactions/` which does not exist (only `src/discord/interactions/`), so these loaders always find zero files

### Phase 10 — Administration (new modules)

All accessible via `/orbit` home navigation. Each is an Orbit UI view registered in `OrbitClient.ts`:

- **ClientProfileView** — Customer lookup by Discord ID, profile stats, VIP toggle, block/unblock, order history, links to `order_detail`
- **Coupon module** — `Coupon` model, `CouponRepository`, `CouponService` with `validate()` and `apply()` methods. Percentage/fixed discounts, expiry, usage limits, user/role restriction. Views: `CouponsListView`, `CouponFormView`
- **StatisticsView** — Aggregation-based dashboard via `StatisticsService` (uses MongoDB `aggregate()` on Order, Payment, Ticket, Customer collections). Shows 30-day period stats, best-selling services, returning customers, ticket/payment breakdowns
- **LogsView** — Read-only viewer over `LogEntry` model (persisted by `LogService`). Supports category filtering + pagination. Categories match `LogCategory` enum: purchase, payment, ticket, admin, config, error, system

### Miscellaneous

- `docs/` directory is empty — the roadmap document referenced in the original AGENTS.md was never created
- `tsconfig.json` `include` has a suspicious `"src/commands/admin/service/.ts"` entry — likely stale/config error
- `CustomerService` creates its own `CustomerRepository` internally (not injected) — inconsistency with the rest of the DI pattern
- Commands use `export default` (OrbitCommand); events and interactions use named exports
- Logger is custom (colored console output) with `LogCategory` enum — no external logging library
