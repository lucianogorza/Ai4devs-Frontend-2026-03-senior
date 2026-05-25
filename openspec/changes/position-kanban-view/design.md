## Context

El frontend de LTI está construido con Create React App + TypeScript + React Bootstrap. `App.tsx` es aún el boilerplate de CRA, sin routing. `Positions.tsx` usa datos mock sin conectar a la API. Los componentes (`Positions.tsx`, `RecruiterDashboard.js`, `AddCandidateForm.js`) existen pero no están montados en la app. El backend ya expone los dos endpoints necesarios bajo el prefijo `/position` (singular), sirviendo en `http://localhost:3010`. `react-router-dom` v6 está instalado pero no inicializado. `axios` no está instalado.

## Goals / Non-Goals

**Goals:**
- Activar el routing en `App.tsx` con `react-router-dom` v6 (`BrowserRouter` + `Routes`)
- Añadir la ruta `/positions/:id` que renderiza el nuevo componente `PositionDetail`
- Conectar `Positions.tsx` a la API real y hacer funcional el botón "Ver proceso"
- Construir la vista kanban en `PositionDetail.tsx`: columnas por fase, tarjetas por candidato, puntuación visual
- Diseño responsive: columnas horizontales en escritorio, apiladas en móvil (< 768 px)

**Non-Goals:**
- Drag & drop de tarjetas (otra issue)
- Autenticación o autorización
- Paginación de candidatos
- Edición de candidatos o cambio manual de fase desde esta vista

## Decisions

### D1 — `fetch` nativo en lugar de `axios`
`axios` no está instalado y `candidateService.js` lo referencia sin que esté en `package.json`. Para no alterar dependencias ni introducir inconsistencias, `positionService.ts` usará `fetch` nativo con tipos explícitos. El patrón es igual de claro y no requiere instalación.

**Alternativa descartada:** instalar `axios` para homogeneizar con `candidateService.js`. Descartado porque añade una dependencia que resuelve un problema ya cubierto por la plataforma y porque `candidateService.js` está desconectado de la app (no hay routing aún).

### D2 — Llamadas a API en paralelo con `Promise.all`
`PositionDetail` necesita tanto el flujo de entrevistas como la lista de candidatos. Ambas llamadas son independientes; lanzarlas en paralelo reduce el tiempo de carga percibido a `max(t_flow, t_candidates)` en lugar de `t_flow + t_candidates`.

```ts
const [flowData, candidates] = await Promise.all([
  getInterviewFlow(id),
  getCandidatesByPosition(id)
]);
```

### D3 — `positionService.ts` como capa de servicio dedicada
Aísla la lógica de red y los tipos TypeScript del componente. Cualquier cambio de URL o forma de respuesta del backend se resuelve en un solo archivo. Sigue el patrón ya iniciado en `candidateService.js`.

### D4 — Columnas ordenadas por `orderIndex`, join por nombre de fase
El backend devuelve `currentInterviewStep` como string (nombre de la fase). El join con `interviewSteps` se hace por `step.name === candidate.currentInterviewStep`. Las columnas se ordenan por `step.orderIndex` antes de renderizar.

**Riesgo:** si el nombre de una fase cambia en el backend entre las dos llamadas (improbable en el contexto de esta app), un candidato puede quedar sin columna asignada. Mitigación: renderizar los candidatos huérfanos en una columna "Sin fase" o simplemente omitirlos y documentarlo.

### D5 — Desenvuelto del nivel extra de anidamiento en la respuesta del interviewflow
El controlador hace `res.json({ interviewFlow })` donde `interviewFlow` es el objeto `{ positionName, interviewFlow: {...} }` del servicio. Esto produce una respuesta doblemente anidada. `positionService.ts` desenvuelve esto transparentemente devolviendo `data.interviewFlow` directamente.

### D6 — CSS responsive con Bootstrap grid
Las columnas del kanban se implementan con `Row` + `Col` de React Bootstrap. En escritorio: `Col md={Math.max(2, Math.floor(12 / numSteps))}` (mínimo 2 columnas de 12). En móvil: sin clase `md`, se apila automáticamente (Bootstrap grid por defecto). Para muchas columnas (> 6) se añade scroll horizontal con `overflow-x: auto` en el contenedor.

## Risks / Trade-offs

- **URL del backend es `/position` (singular), no `/positions`** → Los tests y los comentarios del enunciado mencionan `/positions`. El servicio debe usar la URL real. Mitigación: comentario explícito en `positionService.ts`.
- **`Positions.tsx` usa datos mock** → Al conectarlo a la API real hay que añadir `id` al tipo y los mock data deberán incluir ids reales o eliminarse. Si la API no está corriendo en local, la página mostrará un estado de error. Mitigación: estado de loading/error explícito.
- **`App.tsx` reemplaza el boilerplate** → El router envuelve toda la app; no hay layout global todavía. Menú y footer no están implementados. Esta historia asume que el layout global ya existe o lo delega a otra issue. Mitigación: documentar en la DoD que el layout global es fuera de alcance.
- **`jest.config.js` no existe en frontend** → `npm test` en frontend fallará hasta que se cree. Mitigación: crear el archivo de config como parte de esta issue o documentarlo como bloqueante externo.

## Migration Plan

1. No hay cambios de schema de base de datos ni migraciones.
2. Los endpoints de backend no se modifican.
3. El cambio es aditivo en frontend: se añaden archivos nuevos y se modifica `App.tsx` (que actualmente es boilerplate sin funcionalidad real) y `Positions.tsx` (que actualmente usa datos mock).
4. Rollback: revertir `App.tsx` y `Positions.tsx` a su estado anterior y eliminar los archivos nuevos.

## Open Questions

- ¿El layout global (menú superior, footer) ya existe o se implementará en otra issue? Esta historia asume que existe y que `PositionDetail` solo necesita renderizar el contenido interno de la página.
- ¿La puntuación tiene un máximo conocido distinto de 5? El backend devuelve `averageScore` como número sin límite explícito; se asume máx. 5 para la representación visual con círculos.
