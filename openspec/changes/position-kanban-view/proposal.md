## Why

El botón "Ver proceso" en el listado de posiciones (`/positions`) no tiene funcionalidad: los reclutadores no pueden ver el estado de los candidatos por posición sin navegar manualmente. Esta vista kanban resuelve esa brecha dando una visión inmediata del pipeline de contratación por posición.

## What Changes

- Nuevo componente `PositionDetail.tsx`: página kanban en `/positions/:id` que muestra candidatos agrupados por fase del proceso de entrevistas.
- Nuevo servicio `positionService.ts`: encapsula las llamadas HTTP a los endpoints de backend ya existentes (`GET /position/:id/interviewflow` y `GET /position/:id/candidates`).
- `App.tsx` pasa de boilerplate CRA a un router con `BrowserRouter` + `Routes` que registra `/positions` y `/positions/:id`.
- `Positions.tsx` actualizado: añade `id` al tipo `Position`, conecta datos reales desde API y usa `useNavigate` en el botón "Ver proceso".

## Capabilities

### New Capabilities

- `position-kanban`: Vista kanban de candidatos por posición — muestra columnas por fase de entrevista con tarjetas de candidato (nombre completo + puntuación media visual). Incluye navegación de vuelta a `/positions` y diseño responsive (columnas verticales en móvil).

### Modified Capabilities

- `positions-list`: El listado de posiciones pasa de datos mock a datos reales de API, y el botón "Ver proceso" queda operativo con navegación a `/positions/:id`.

## Impact

- **Frontend — archivos modificados:** `frontend/src/App.tsx`, `frontend/src/components/Positions.tsx`
- **Frontend — archivos nuevos:** `frontend/src/components/PositionDetail.tsx`, `frontend/src/services/positionService.ts`
- **Backend:** sin cambios de código; los endpoints `GET /position/:id/interviewflow` y `GET /position/:id/candidates` ya están implementados y en producción.
- **Dependencias:** `react-router-dom` v6 ya instalado. `axios` no instalado → se usará `fetch` nativo.
- **APIs consumidas:** `http://localhost:3010/position/:id/interviewflow` y `http://localhost:3010/position/:id/candidates` (prefijo `/position` singular, rutas en minúsculas).
