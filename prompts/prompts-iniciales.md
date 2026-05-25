# Prompts iniciales

Registro de los prompts utilizados para inicializar el proyecto, el modelo de IA empleado y un resumen de la respuesta obtenida.

---

## Prompt 1 — Inicialización del proyecto (`/init`)

**Modelo de IA:** Claude Sonnet 4.6 (`claude-sonnet-4-6`) — Claude Code

**Prompt enviado:**

```
/init

Please analyze this codebase and create a CLAUDE.md file, which will be given
to future instances of Claude Code to operate in this repository.

What to add:
1. Commands that will be commonly used, such as how to build, lint, and run
   tests. Include the necessary commands to develop in this codebase, such as
   how to run a single test.
2. High-level code architecture and structure so that future instances can be
   productive more quickly. Focus on the "big picture" architecture that
   requires reading multiple files to understand.
```

**Resumen de la respuesta:**

Se analizó el repositorio (backend Express + TypeScript + Prisma, frontend Create React App, PostgreSQL vía Docker) y se generó el archivo `CLAUDE.md` en la raíz del proyecto. El documento incluye:

- **Comandos** separados para `backend/` y `frontend/`: `docker-compose up -d` para la base de datos, `npm run dev` (ts-node-dev) para el backend, `npm run build`/`start`, y cómo ejecutar un test individual con Jest (`npx jest <archivo>` / `npx jest -t "<nombre>"`).
- **Arquitectura del backend**: flujo en capas `routes → controllers → application/services → domain/models → Prisma`, destacando que los modelos de dominio siguen un estilo _active-record_ (cada clase envuelve su propio `PrismaClient`, con `save()` que decide crear o actualizar según `this.id` y agregados persistidos con `create` anidado de Prisma). Convenciones tomadas de `ManifestoBuenasPracticas.md` (DDD, SOLID, DRY).
- **Gotchas detectados**: comentarios y mensajes de error en español; `schema.prisma` con `DATABASE_URL` hardcodeada frente a las variables `DB_*` de `.env`; doble implementación del POST de candidatos (la ruta llama al servicio salteándose el controller); la capa `infrastructure/`/repositorio que menciona el README no existe realmente; el frontend es en gran parte scaffold de CRA (`App.tsx` es boilerplate, componentes sin conectar) y su `npm test` referencia un `jest.config.js` inexistente.

Puertos: backend en `http://localhost:3010`, frontend en `http://localhost:3000`.

---

## Prompt 2 — Enriquecimiento de historia de usuario (`/enrich:user-story`)

**Modelo de IA:** Claude Sonnet 4.6 (`claude-sonnet-4-6`) — Claude Code

**Prompt enviado:**

```
/enrich:user-story

Implementar el botón "Ver proceso" de la url del frontend "/positions".
Crear la página "positions/:id" para visualizar y gestionar los diferentes
candidatos de una posición específica.
Interfaz sea tipo kanban, mostrando los candidatos como tarjetas en diferentes
columnas que representan las fases del proceso de contratación.
[...especificación completa con endpoints, diseño y restricciones de responsive]
```

**Resumen de la respuesta:**

Se analizó el código existente (`Positions.tsx`, `positionRoutes.ts`, `positionController.ts`, `positionService.ts`) y se detectaron varias discrepancias respecto al enunciado original. Se generó el archivo `docs/20260525-kanban-candidatos-por-posicion.md` con la historia enriquecida, que incluye:

- **Discrepancias críticas detectadas**: la URL real del backend es `/position` (singular, no `/positions`) y la ruta es `interviewflow` en minúsculas; la respuesta del endpoint está doblemente anidada (`response.data.interviewFlow.positionName`); `axios` no está instalado en el frontend pese a que `candidateService.js` lo importa.
- **Archivos a crear/modificar** con su propósito exacto: `PositionDetail.tsx`, `positionService.ts` (nuevos), `App.tsx`, `Positions.tsx` (modificados).
- **Interfaces TypeScript** para las respuestas del API y skeleton de implementación del servicio con `fetch` nativo.
- **Tabla de casos borde** (posición no encontrada, candidato sin fase, `averageScore: 0`).
- **Definición de Terminado** (DoD) con 10 criterios verificables.
- **Requisitos no funcionales**: llamadas en paralelo con `Promise.all`, accesibilidad mínima con `aria-label`, sin dependencias nuevas.
- **Plan de tests**: backend (ya existen, indicar qué falta), frontend con `@testing-library/react`.

---

## Prompt 3 — Propuesta OpenSpec (`/opsx:propose`)

**Modelo de IA:** Claude Sonnet 4.6 (`claude-sonnet-4-6`) — Claude Code

**Prompt enviado:**

```
/opsx:propose @docs/20260525-kanban-candidatos-por-posicion.md
```

**Resumen de la respuesta:**

Se creó el change `position-kanban-view` en `openspec/changes/position-kanban-view/` (schema `spec-driven`) y se generaron los 4 artefactos requeridos antes de poder aplicar:

- **`proposal.md`**: motivación (botón "Ver proceso" sin funcionalidad), qué cambia (nuevos archivos, routing, botón operativo), capacidades nuevas (`position-kanban`) y modificadas (`positions-list`), impacto (solo frontend, backend sin tocar).
- **`design.md`**: 6 decisiones técnicas documentadas con alternativas — uso de `fetch` nativo en lugar de `axios`, `Promise.all` para cargar fases y candidatos en paralelo, `positionService.ts` como capa de servicio, join por nombre de fase (`currentInterviewStep === step.name`), desenvolvimiento del nivel extra de anidamiento de la respuesta, y CSS responsive con Bootstrap grid. Riesgos y plan de migración.
- **`specs/position-kanban/spec.md`** y **`specs/positions-list/spec.md`**: requisitos en formato SHALL con escenarios WHEN/THEN — navegación, cabecera, columnas dinámicas, tarjetas con puntuación, responsive, estados de carga/error.
- **`tasks.md`**: 25 tareas agrupadas en 6 grupos (routing, servicio, Positions.tsx, PositionDetail.tsx, responsive, verificación).

---

## Prompt 4 — Implementación (`/opsx:apply`)

**Modelo de IA:** Claude Sonnet 4.6 (`claude-sonnet-4-6`) — Claude Code

**Prompt enviado:**

```
/opsx:apply
```

**Resumen de la respuesta:**

Se implementaron las 25 tareas del change `position-kanban-view`. Archivos creados o modificados:

- **`frontend/src/App.tsx`** — reemplazado el boilerplate de CRA por `BrowserRouter` + `Routes` con rutas `/`, `/positions` y `/positions/:id`. Se detectó y eliminó `App.js` (CRA boilerplate `.js` que shadowing al `.tsx` en la resolución de webpack, bloqueando el routing).
- **`frontend/src/services/positionService.ts`** — servicio nuevo con interfaces TypeScript (`InterviewStep`, `InterviewFlowResponse`, `Candidate`) y funciones `getInterviewFlow` / `getCandidatesByPosition` usando `fetch` nativo, con desenvolvimiento explícito del nivel extra de anidamiento del backend.
- **`frontend/src/components/Positions.tsx`** — añadido campo `id: number` al tipo `Position`, ids a los datos mock, e `useNavigate` en el botón "Ver proceso".
- **`frontend/src/components/PositionDetail.tsx`** — componente kanban completo: carga en paralelo con `Promise.all`, ordenación de fases por `orderIndex`, cabecera con título y botón de volver (`aria-label`), columnas Bootstrap por fase, tarjetas con nombre y puntuación visual (`ScoreDots`), estados de loading/error/vacío.
- **`frontend/src/index.tsx`** — añadida importación de `bootstrap/dist/css/bootstrap.min.css` (no estaba importado en ningún lugar del proyecto).

Verificación con Playwright headless: 12 checks pasando incluyendo navegación, datos reales del backend, puntuación visual, error state y responsive móvil.

---

## Prompt 5 — Tests e2e y actualización de CLAUDE.md

**Modelo de IA:** Claude Sonnet 4.6 (`claude-sonnet-4-6`) — Claude Code

**Prompt enviado:**

```
- Actualizar CLAUDE.md para indicar que el repo utiliza Playwright para tests e2e en Frontend.
- Agregar los tests e2e al desarrollo especificado y aplicado en esta sesión.
```

**Resumen de la respuesta:**

- **`frontend/e2e/position-kanban.spec.ts`** — suite de 12 tests e2e con `@playwright/test` cubriendo: listado de posiciones (tarjetas visibles, navegación con "Ver proceso"), vista kanban (título, back button, 3 columnas por fase, candidatos en columna correcta, círculos de puntuación por score, "Sin puntuación" para score 0), estado de error para posición inexistente, y responsive (columnas apiladas verticalmente a 375px con viewport forzado en el test).
- **`frontend/playwright.config.ts`** — configuración con `baseURL: http://localhost:3000`, dos proyectos (`chromium` y `mobile/iPhone SE`), sin `webServer` (requiere arranque manual previo).
- **`frontend/package.json`** — añadidos scripts `e2e` y `e2e:ui`, y `@playwright/test` como devDependency.
- **`CLAUDE.md`** — actualizado con comando `npm run e2e`, estado actualizado del frontend (routing real, Bootstrap importado, componentes conectados), sección "Tests e2e (Playwright)" con requisitos y suites existentes.

---

## Prompt 6 — Fix scroll horizontal en desktop (sesión anterior)

**Modelo de IA:** Claude Sonnet 4.6 (`claude-sonnet-4-6`) — Claude Code

**Prompt enviado:**

```
En desktop el contenedor de las tarjetas tiene un scroll horizontal y no debería
tenerlo. Las tarjetas tienen que ajustar su ancho para entrar en el contenedor.
```

**Resumen de la respuesta:**

Se identificó que `flex-md-nowrap` en el `Row` de Bootstrap impedía el cálculo correcto de anchos de columna con los gutters de `g-3`, y que `overflowX: 'auto'` en el wrapper div exponía el overflow resultante. Solución: eliminar ambos y dejar que el Bootstrap grid reparta el espacio con `Col xs={12} md={colSize}` — en desktop 3 columnas de `md={4}` ocupan exactamente las 12 columnas del grid sin overflow; en móvil `xs={12}` apila verticalmente. Verificado con Playwright: `scrollWidth === clientWidth` (sin scroll) y columnas apiladas en 375 px. Los 12 tests e2e siguen pasando.

---

## Prompt 7 — Enriquecimiento de historia de usuario: drag & drop (`/enrich:user-story`)

**Modelo de IA:** Claude Sonnet 4.6 (`claude-sonnet-4-6`) — Claude Code

**Prompt enviado:**

```
/enrich:user-story

Permitir actualizar la fase en la que se encuentra un candidato solo arrastrando su tarjeta.
Utilizar endpoint de backend:

### PUT /candidates/:id/stage
Este endpoint actualiza la etapa del candidato movido. Permite modificar la fase actual del
proceso de entrevista en la que se encuentra un candidato específico, a través del parámetro
"new_interview_step" y proporcionando el interview_step_id correspondiente a la columna en la
cual se encuentra ahora el candidato.
Payload: { "applicationId": "1", "currentInterviewStep": "3" }
Response: { "message": "Candidate stage updated successfully", "data": { ... } }

Desarrollar test e2e
```

**Resumen de la respuesta:**

Se analizaron `PositionDetail.tsx`, `positionService.ts`, `candidateController.ts`, `candidateService.ts` y `Application.ts` para detectar discrepancias y contexto técnico. Se generó el archivo `docs/20260525-drag-drop-cambio-fase-candidato.md` con la historia enriquecida, que incluye:

- **Discrepancias críticas detectadas**: la URL real del endpoint es `PUT http://localhost:3010/candidates/:candidateId` (montado como `router.put('/:id', ...)` en `candidateRoutes.ts`); el payload usa `currentInterviewStep` como **ID numérico** del `InterviewStep` destino (no el nombre), mientras que el frontend almacena el nombre de fase como string para visualización.
- **Estrategia de actualización optimista con rollback**: la tarjeta se mueve inmediatamente en la UI al hacer drop; si el API devuelve error (4xx/5xx), la tarjeta vuelve a su columna original y se muestra un mensaje de error.
- **Archivos a modificar**: solo `frontend/src/services/positionService.ts` (añadir `updateCandidateStage`) y `frontend/src/components/PositionDetail.tsx` (añadir DnD con HTML5 Drag and Drop API nativo, sin dependencias nuevas).
- **Casos borde**: drop en misma columna (sin llamada API), cancelación por Escape, múltiples candidatos, error de red.
- **Definición de Terminado** con 10 criterios verificables y requisitos no funcionales (sin librerías DnD, TypeScript estricto, `aria-grabbed`/`aria-dropeffect`).
- **Tests e2e con Playwright**: 3 tests especificados con código completo — arrastre exitoso, drop en misma columna (no llama API), rollback en error 404 — usando `page.route` para aislar el estado de la BD.

---

## Prompt 8 — Propuesta OpenSpec: drag & drop (`/opsx:propose`)

**Modelo de IA:** Claude Sonnet 4.6 (`claude-sonnet-4-6`) — Claude Code

**Prompt enviado:**

```
/opsx:propose @docs/20260525-drag-drop-cambio-fase-candidato.md
```

**Resumen de la respuesta:**

Se creó el change `drag-drop-cambio-fase-candidato` en `openspec/changes/drag-drop-cambio-fase-candidato/` (schema `spec-driven`) y se generaron los 4 artefactos. Nota: el CLI de `openspec` falló con Node v12 (el shell usa v12 pero el binario está instalado en v24); se resolvió invocándolo directamente con `/home/luciano/.nvm/versions/node/v24.11.0/bin/node`.

- **`proposal.md`**: motivación (kanban de solo lectura sin capacidad de gestión activa), qué cambia (DnD nativo + `updateCandidateStage` + 3 tests e2e, sin dependencias nuevas), capabilities `candidate-stage-drag-drop` (nueva) y `position-kanban` (modificada para añadir interactividad).
- **`design.md`**: 4 decisiones técnicas — HTML5 DnD API nativo vs. librerías (coste desproporcionado), actualización optimista vs. esperar confirmación, estado de arrastre local al componente, `data-testid` en columnas para selectores de test robustos. Riesgos: accesibilidad de teclado limitada, touch no soportado, race condition en drops rápidos.
- **`specs/candidate-stage-drag-drop/spec.md`**: 3 requirements nuevos (arrastre, no llamar API en misma columna, cancelación) con escenarios WHEN/THEN.
- **`specs/position-kanban/spec.md`** (delta): MODIFIED — tarjetas pasan a ser `draggable`; ADDED — columnas como zonas de drop con `data-testid`.
- **`tasks.md`**: 25 tareas en 6 grupos (servicio, estado del componente, handlers DnD, JSX, tests e2e, verificación).

---

## Prompt 9 — Implementación: drag & drop (`/opsx:apply`)

**Modelo de IA:** Claude Sonnet 4.6 (`claude-sonnet-4-6`) — Claude Code

**Prompt enviado:**

```
/opsx:apply
```

**Resumen de la respuesta:**

Se implementaron las 25 tareas del change `drag-drop-cambio-fase-candidato`. Archivos modificados:

- **`frontend/src/services/positionService.ts`** — añadida interfaz `UpdateStageResponse` y función `updateCandidateStage(candidateId, applicationId, newInterviewStepId)` que llama a `PUT /candidates/:candidateId` serializando los parámetros como string, con manejo de errores que propaga el mensaje del API.
- **`frontend/src/components/PositionDetail.tsx`** — 2 estados nuevos (`draggedCandidate`, `dragError`); 4 handlers (`handleDragStart`, `handleDragOver`, `handleDrop` con actualización optimista + rollback, `handleDragEnd`); atributos DnD en el JSX (`draggable`, `onDragStart/End`, `onDragOver/Drop`, `data-testid`, `aria-grabbed`, `aria-dropeffect`); alerta `alert-danger` para errores de drag.
- **`frontend/e2e/position-kanban.spec.ts`** — suite `'Drag & Drop — cambio de fase'` con 3 tests: arrastre exitoso (con mock PUT 200 para no modificar BD), misma columna no llama API, rollback en error 404.

**Incidente durante la verificación:** el primer test modificó la BD real (Carlos García pasó a Technical Interview) porque se olvidó el mock PUT en test 1. Esto contaminó los tests posteriores. Se diagnosticó leyendo los error-context de Playwright, se reseteó la BD vía `curl PUT /candidates/3` con `applicationId: 4` (no 2 como se asumía inicialmente), y se corrigieron los tests añadiendo mock PUT en test 1 y cambiando las aserciones para evitar fallos de "strict mode violation" (`.filter({ hasText })` en lugar de `.toContainText` sobre múltiples elementos) y de "element(s) not found" (`toHaveCount(0)` en lugar de `not.toContainText`).

Resultado final: **15/15 tests chromium pasan** (12 existentes + 3 nuevos DnD). Compilación TypeScript sin errores. Backend sin regresiones (misma tasa pre-existente: 3 pasan / 5 fallan).

---

## Prompt 10 — Archivado del change (`/opsx:archive`)

**Modelo de IA:** Claude Sonnet 4.6 (`claude-sonnet-4-6`) — Claude Code

**Prompt enviado:**

```
/opsx:archive
```

**Resumen de la respuesta:**

Se verificó que los 4 artefactos y las 25 tareas estaban completos. Se detectaron 2 delta specs (`candidate-stage-drag-drop` y `position-kanban`) y se eligió sincronizarlos antes de archivar. El subagente de sincronización creó manualmente los main specs (el skill `openspec-sync-specs` no estaba registrado):

- **`openspec/specs/candidate-stage-drag-drop/spec.md`** — creado nuevo con los 3 requirements limpios (sin marcadores de delta).
- **`openspec/specs/position-kanban/spec.md`** — creado fusionando la base del change `position-kanban-view` (que nunca fue sincronizado) con el delta MODIFIED/ADDED del change actual: se actualizó el requirement "Tarjetas de candidato" añadiendo comportamiento draggable y se insertó el nuevo requirement "Columnas del kanban como zonas de drop".

El change fue movido a `openspec/changes/archive/2026-05-25-drag-drop-cambio-fase-candidato/`.
