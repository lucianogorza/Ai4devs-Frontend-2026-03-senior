## Context

El kanban (`PositionDetail.tsx`) ya renderiza candidatos por columna/fase pero es de solo lectura. El backend expone `PUT /candidates/:id` (`updateCandidateStageController`) que actualiza `Application.currentInterviewStep` dado un `candidateId`, `applicationId` y el nuevo `InterviewStep.id`. El frontend necesita conectar el gesto de arrastre con ese endpoint sin introducir dependencias nuevas.

Estado actual del componente:
- `steps: InterviewStep[]` — fases del proceso, cada una con `id`, `name`, `orderIndex`.
- `candidates: Candidate[]` — candidatos con `id` (candidateId), `applicationId`, `currentInterviewStep` (nombre de fase como string).

## Goals / Non-Goals

**Goals:**
- Arrastre de tarjetas entre columnas usando HTML5 Drag and Drop API nativo.
- Actualización optimista de la UI con rollback en error.
- Llamada a `PUT /candidates/:candidateId` con el `step.id` de la columna destino.
- 3 tests e2e nuevos en la suite Playwright existente.

**Non-Goals:**
- Librerías de DnD (react-beautiful-dnd, @dnd-kit/core).
- Soporte táctil (touch events).
- Restricciones de orden de fases (el reclutador puede mover a cualquier columna).
- Animaciones CSS más allá de opacidad básica.
- Reordenación de tarjetas dentro de una misma columna.

## Decisions

### Decisión 1: HTML5 Drag and Drop API nativo, sin librería

**Elegido:** atributo `draggable` + eventos `dragstart / dragover / drop / dragend` del DOM.

**Alternativas consideradas:**
- `react-beautiful-dnd`: accesible y animado, pero añade una dependencia y requiere refactorizar la estructura de columnas a su modelo de `Droppable/Draggable`. Coste desproporcionado para el alcance.
- `@dnd-kit/core`: más moderno y ligero, soporta touch. Mismo argumento: coste de incorporación y aprendizaje injustificado.

**Rationale:** la API nativa cubre el caso de uso (arrastre entre columnas en desktop) con cero dependencias y cambios mínimos en el JSX existente.

### Decisión 2: Actualización optimista con rollback

**Elegido:** actualizar `candidates` en estado local inmediatamente al hacer drop, llamar al API en background; si falla, restaurar el snapshot anterior.

**Alternativas consideradas:**
- Actualizar solo tras confirmación del API: el candidato no se mueve hasta que el servidor responde (~200-500ms de latencia visible). UX degradada.
- Recargar datos completos tras cada drop: costoso, causa parpadeo y anula la sensación de fluidez.

**Rationale:** la actualización optimista es el patrón estándar para acciones de drag & drop en kanbans (Trello, Jira). El rollback garantiza consistencia en caso de fallo.

### Decisión 3: Estado de arrastre en el componente (no contexto global)

**Elegido:** `useState<Candidate | null>` local en `PositionDetail.tsx` para almacenar el candidato siendo arrastrado.

**Rationale:** el drag & drop es una interacción local a esta vista. Elevar el estado a contexto o store global añadiría complejidad sin beneficio. Si en el futuro hay más interacciones globales, se puede migrar.

### Decisión 4: `data-testid="column-{step.id}"` en columnas

**Elegido:** atributo `data-testid` en el `div` contenedor de cada columna.

**Rationale:** los selectores de Playwright que dependen de clases CSS (`.bg-light.rounded`) son frágiles ante cambios de estilos. `data-testid` expone un contrato estable entre el componente y los tests, independiente del diseño visual.

## Risks / Trade-offs

- **Accesibilidad limitada** — HTML5 DnD no es accesible por teclado. Los usuarios que navegan sin ratón no pueden mover tarjetas. → Aceptado para esta iteración; se documentará como deuda técnica.
- **Touch no soportado** — en dispositivos móviles los eventos `drag*` del DOM no se disparan de forma nativa. La funcionalidad no estará disponible en móvil. → Aceptado; el kanban en móvil ya apila columnas verticalmente y no es el caso de uso principal.
- **Race condition en drops rápidos** — si el usuario mueve el mismo candidato dos veces antes de que el primer PUT responda, el segundo drop tomará el snapshot incorrecto para rollback. → Mitigación: deshabilitar `draggable` o ignorar nuevos drops mientras una petición esté en vuelo (añadir estado `isDragging/isUpdating`). Fuera de alcance en esta iteración; riesgo bajo en la práctica.

## Migration Plan

No hay migración de datos ni cambios de API. El despliegue es un cambio frontend puro:
1. Merge de los cambios en `PositionDetail.tsx` y `positionService.ts`.
2. Ejecutar `npm run build` en `frontend/` para verificar que compila sin errores TypeScript.
3. Ejecutar `npm run e2e` para verificar que los tests existentes no regressionan y los nuevos pasan.
4. Sin rollback especial: si hay un problema, el cambio puede revertirse sin impacto en base de datos o contratos de API.

## Open Questions

- ¿Debe mostrarse el mensaje de error de rollback como alerta Bootstrap (`alert-danger`) temporal o como estado persistente hasta el siguiente drag exitoso? → Pendiente de decisión de producto; implementar como alerta temporal (desaparece tras 3-5 segundos) como primera iteración.
