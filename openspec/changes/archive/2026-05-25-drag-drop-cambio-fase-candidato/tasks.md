## 1. Servicio — añadir updateCandidateStage

- [x] 1.1 En `frontend/src/services/positionService.ts`, añadir la interfaz `UpdateStageResponse` con los campos: `message: string` y `data` (id, positionId, candidateId, applicationDate, currentInterviewStep, notes, interviews)
- [x] 1.2 En `frontend/src/services/positionService.ts`, añadir la función `updateCandidateStage(candidateId: number, applicationId: number, newInterviewStepId: number): Promise<UpdateStageResponse>` que llama a `PUT ${BASE_URL}/candidates/${candidateId}` con `Content-Type: application/json` y body `{ applicationId: String(applicationId), currentInterviewStep: String(newInterviewStepId) }`
- [x] 1.3 Verificar que la función lanza un `Error` con el mensaje del API cuando la respuesta no es `ok`

## 2. Componente — estado de arrastre

- [x] 2.1 En `frontend/src/components/PositionDetail.tsx`, importar `updateCandidateStage` desde `positionService`
- [x] 2.2 Añadir estado `const [draggedCandidate, setDraggedCandidate] = useState<Candidate | null>(null)`
- [x] 2.3 Añadir estado `const [dragError, setDragError] = useState<string | null>(null)`

## 3. Componente — handlers de drag & drop

- [x] 3.1 Implementar `handleDragStart(candidate: Candidate)`: asigna `draggedCandidate` y limpia `dragError`
- [x] 3.2 Implementar `handleDragOver(e: React.DragEvent<HTMLDivElement>)`: llama a `e.preventDefault()`
- [x] 3.3 Implementar `handleDrop(e: React.DragEvent<HTMLDivElement>, targetStep: InterviewStep)`: llama a `e.preventDefault()`, devuelve sin hacer nada si `draggedCandidate` es null o si `draggedCandidate.currentInterviewStep === targetStep.name`, de lo contrario ejecuta la actualización optimista y llama a `updateCandidateStage`
- [x] 3.4 En `handleDrop`, guardar snapshot de `candidates` antes de la actualización optimista para usarlo en rollback
- [x] 3.5 En `handleDrop`, si `updateCandidateStage` lanza error: restaurar `candidates` con el snapshot y asignar `dragError` con el mensaje
- [x] 3.6 Implementar `handleDragEnd()`: limpia `draggedCandidate` (para cancelaciones por Escape o drop inválido)

## 4. Componente — cambios en JSX

- [x] 4.1 En el `div` contenedor de cada columna: añadir `data-testid={`column-${step.id}`}`, `onDragOver={handleDragOver}` y `onDrop={(e) => handleDrop(e, step)}`
- [x] 4.2 En cada `Card` de candidato: añadir `draggable`, `onDragStart={() => handleDragStart(candidate)}`, `onDragEnd={handleDragEnd}` y `style={{ opacity: draggedCandidate?.applicationId === candidate.applicationId ? 0.5 : 1, cursor: 'grab' }}`
- [x] 4.3 Añadir `aria-grabbed={draggedCandidate?.applicationId === candidate.applicationId}` a cada `Card`
- [x] 4.4 Añadir `aria-dropeffect="move"` a cada `div` contenedor de columna
- [x] 4.5 Mostrar `dragError` como alerta visible al reclutador (usar un `div` con clase `alert alert-danger` o el estado `error` existente); la alerta debe desaparecer tras el siguiente drag exitoso (limpiar en `handleDragStart`)

## 5. Tests e2e — nueva suite en position-kanban.spec.ts

- [x] 5.1 En `frontend/e2e/position-kanban.spec.ts`, añadir `test.describe('Drag & Drop — cambio de fase', ...)` con `beforeEach` que navega a `/positions/1` y espera que `h2` no esté vacío
- [x] 5.2 Añadir test `'arrastrar candidato a otra columna lo mueve visualmente'`: usa `sourceCard.dragTo(targetColumn)` para mover "Carlos García" de la columna 0 a `[data-testid="column-2"]`; verificar que la columna 0 ya no contiene "Carlos García" y que la columna 1 sí
- [x] 5.3 Añadir test `'arrastrar a la misma columna no llama al API'`: interceptar rutas `**/candidates/**` con `page.route`; arrastrar "Jane Smith" a su misma columna; verificar que `apiCallMade === false` y que "Jane Smith" sigue en la columna 1
- [x] 5.4 Añadir test `'en error de API la tarjeta vuelve a la columna original'`: mockear `PUT **/candidates/**` para devolver status 404; arrastrar "Carlos García" a otra columna; esperar que la columna 0 vuelva a contener "Carlos García" en 5s; verificar que hay un elemento `.text-danger` o `[role="alert"]` visible

## 6. Verificación final

- [x] 6.1 Ejecutar `npm run build` en `frontend/` y confirmar que no hay errores de compilación TypeScript
- [x] 6.2 Ejecutar `npm run e2e` en `frontend/` y confirmar que los 12 tests existentes siguen pasando
- [x] 6.3 Confirmar que los 3 tests nuevos de drag & drop pasan
- [x] 6.4 Ejecutar `npm test` en `backend/` y confirmar que los tests unitarios existentes no han regresionado
