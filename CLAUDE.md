# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

LTI — a talent/applicant tracking system (ATS). Full-stack: an Express + TypeScript + Prisma backend and a Create React App (TypeScript) frontend, with PostgreSQL run via Docker. The domain models recruiting: candidates apply to positions, move through interview-flow steps, and are scored in interviews.

## Commands

Each side has its own `package.json`; run commands from `backend/` or `frontend/`. The root `package.json` only points Prisma at `backend/prisma/schema.prisma`.

**Database (run first, from repo root):**
```sh
docker-compose up -d          # starts PostgreSQL; reads DB_* vars from .env
```

**Backend (`cd backend`):**
```sh
npm run dev                   # ts-node-dev with hot reload (use this for development)
npm run build                 # tsc -> dist/
npm start                     # run compiled dist/index.js
npm test                      # jest (ts-jest)
npx jest path/to/file.test.ts # run a single test file
npx jest -t "test name"       # run tests matching a name
npx prisma generate           # regenerate Prisma client after schema changes
npx prisma migrate dev        # create/apply a migration in dev
```

**Frontend (`cd frontend`):**
```sh
npm start                     # dev server at http://localhost:3000
npm run build
npm run e2e                   # tests e2e con Playwright (requiere frontend en :3000 y backend en :3010)
npm run e2e:ui                # Playwright UI mode para debugging interactivo
npx playwright install chromium  # primera vez: descargar browser (o PLAYWRIGHT_BROWSERS_PATH si ya está cacheado)
```

Backend serves at `http://localhost:3010`, frontend at `http://localhost:3000` (CORS is hardcoded to allow only `localhost:3000` in `backend/src/index.ts`).

## Backend architecture

Layered, DDD-influenced (see `backend/ManifestoBuenasPracticas.md` for the conventions this codebase is written against — DDD entities/aggregates/repositories, SOLID, DRY). A request flows:

```
routes/ -> presentation/controllers/ -> application/services/ -> domain/models/ -> Prisma -> Postgres
```

- **`routes/`** — Express routers, mounted in `src/index.ts` (`/candidates`, `/position`, plus `/upload` for multipart CV uploads via `fileUploadService`).
- **`presentation/controllers/`** — parse/validate request params, map results and errors to HTTP status codes.
- **`application/services/`** — orchestration and business logic; input validation lives in `application/validator.ts` (`validateCandidateData`, with regex rules for name/email/phone/date).
- **`domain/models/`** — **active-record style**: each model class (e.g. `Candidate`) wraps its own `PrismaClient`, has a `constructor(data: any)`, an instance `save()` that does create-vs-update based on `this.id`, and static finders (`findOne`). Aggregates (a `Candidate` owns `Education`, `WorkExperience`, `Resume`, `Application`) are persisted via nested Prisma `create`. This is the layer that talks to the DB — there is no separate repository/infrastructure layer despite what `README.md` describes.

The Prisma schema (`backend/prisma/schema.prisma`) is the source of truth for the data model; `backend/ModeloDatos.md` documents it and `backend/api-spec.yaml` is the OpenAPI spec.

## Conventions and gotchas

- **Code comments and many error messages are in Spanish.** Match the surrounding language when editing a file.
- **`schema.prisma` hardcodes the `DATABASE_URL`** (`postgresql://LTIdbUser:...@localhost:5432/LTIdb`) rather than reading from env, while `docker-compose.yml` builds the DB from `.env` `DB_*` vars. Keep these consistent if you change credentials.
- **The candidate POST path has two implementations:** `routes/candidateRoutes.ts` calls the service `addCandidate` directly, while `presentation/controllers/candidateController.ts` also exposes `addCandidateController`. The route wins; prefer routing through controllers for new endpoints.
- **Tests are colocated** as `*.test.ts` next to the code (`application/services/`, `presentation/controllers/`), using ts-jest.
- **`backend/src/prompts/CreateNewRoute.md`** is the template prompt used to scaffold new endpoints in line with the manifesto.

## Frontend state

The frontend uses CRA + TypeScript + React Bootstrap. `src/App.tsx` has `BrowserRouter` + `Routes` with `/positions` and `/positions/:id`. Bootstrap CSS is imported in `src/index.tsx`. The API base URL (`http://localhost:3010`) is hardcoded in services. It mixes `.js` and `.tsx` — prefer `.tsx` for new files. Note: `frontend/package.json`'s `test` script references `jest.config.js` which does not exist — wire up a Jest config before relying on `npm test`.

Routed components:
- `/positions` → `components/Positions.tsx` — listado de posiciones (datos mock)
- `/positions/:id` → `components/PositionDetail.tsx` — vista kanban de candidatos por posición

Unrouted components (not wired into the app yet): `RecruiterDashboard.js`, `AddCandidateForm.js`, `FileUploader.js`.

Services: `src/services/candidateService.js` (upload CV, add candidate), `src/services/positionService.ts` (interview flow + candidates por posición).

## Tests e2e (Playwright)

Los tests e2e viven en `frontend/e2e/` y usan `@playwright/test`. Configuración en `frontend/playwright.config.ts` (base URL: `http://localhost:3000`, dos proyectos: `chromium` y `mobile`).

**Requisito previo:** arrancar ambos servicios antes de ejecutar:
```sh
# Terminal 1
docker-compose up -d && cd backend && npm run dev
# Terminal 2
cd frontend && npm start
# Terminal 3
cd frontend && npm run e2e
```

Suites existentes (`frontend/e2e/position-kanban.spec.ts`, 12 tests):
- Listado `/positions`: tarjetas visibles, navegación al hacer clic en "Ver proceso"
- Kanban `/positions/:id`: título, botón volver, columnas por fase, candidatos en columna correcta, puntuación visual, "Sin puntuación" para score 0
- Estado de error: posición inexistente muestra mensaje + enlace de vuelta
- Responsive: columnas apiladas verticalmente en viewport < 768 px
