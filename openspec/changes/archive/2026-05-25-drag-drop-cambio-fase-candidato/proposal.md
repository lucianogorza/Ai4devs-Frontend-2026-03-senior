## Why

El tablero kanban muestra el estado de los candidatos por fase pero no permite modificarlo: los reclutadores deben salir de la vista para actualizar la fase de un candidato. Añadir drag & drop elimina esa fricción y convierte el kanban en una herramienta de gestión activa, no solo de consulta.

## What Changes

- `PositionDetail.tsx` recibe soporte de arrastre mediante HTML5 Drag and Drop API: las tarjetas son `draggable`, las columnas aceptan `drop`, la UI aplica actualización optimista y rollback en error.
- `positionService.ts` incorpora la función `updateCandidateStage` que llama a `PUT /candidates/:id` con `applicationId` y el `InterviewStep.id` destino.
- `frontend/e2e/position-kanban.spec.ts` amplía su suite con 3 tests de drag & drop: arrastre exitoso, arrastre a la misma columna (sin llamada API), y rollback en error de API.

## Capabilities

### New Capabilities

- `candidate-stage-drag-drop`: Permite al reclutador arrastrar la tarjeta de un candidato de una columna a otra en el kanban para cambiar su fase en el proceso de entrevista. La UI actualiza de forma optimista y revierte si el backend devuelve error.

### Modified Capabilities

- `position-kanban`: El kanban añade comportamiento interactivo — las tarjetas pasan a ser arrastrables y las columnas se convierten en zonas de drop. No cambian los requisitos de visualización (columnas, tarjetas, puntuación), solo se añaden los de interacción.

## Impact

- **Frontend — archivos modificados:** `frontend/src/components/PositionDetail.tsx`, `frontend/src/services/positionService.ts`, `frontend/e2e/position-kanban.spec.ts`
- **Backend:** sin cambios; el endpoint `PUT /candidates/:id` (`updateCandidateStageController`) ya está implementado en `backend/src/presentation/controllers/candidateController.ts` y montado en `backend/src/routes/candidateRoutes.ts`.
- **Dependencias:** ninguna nueva — se usa HTML5 Drag and Drop API nativo.
- **API consumida:** `PUT http://localhost:3010/candidates/:candidateId` con payload `{ applicationId: string, currentInterviewStep: string }` donde `currentInterviewStep` es el **ID numérico** del `InterviewStep` destino (no el nombre).
- **Dato clave:** la interfaz `Candidate` en `positionService.ts` expone `currentInterviewStep` como nombre de fase (string) para el join visual; el payload al API necesita el `step.id` (number) disponible en el estado `steps` del componente.
