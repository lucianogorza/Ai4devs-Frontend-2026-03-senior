## 1. Routing y estructura de la app

- [x] 1.1 Reemplazar el boilerplate de `frontend/src/App.tsx` con `BrowserRouter` + `Routes` registrando `/`, `/positions` y `/positions/:id`
- [x] 1.2 Importar `Positions` y el nuevo `PositionDetail` en `App.tsx`

## 2. Servicio de posiciones

- [x] 2.1 Crear `frontend/src/services/positionService.ts` con las interfaces `InterviewStep`, `InterviewFlowResponse` y `Candidate`
- [x] 2.2 Implementar `getInterviewFlow(positionId: string)` usando `fetch` a `GET /position/:id/interviewflow`, desenvolviendo la clave `interviewFlow` de la respuesta
- [x] 2.3 Implementar `getCandidatesByPosition(positionId: string)` usando `fetch` a `GET /position/:id/candidates`

## 3. Actualización de Positions.tsx

- [x] 3.1 Añadir campo `id: number` al tipo `Position` en `Positions.tsx`
- [x] 3.2 Añadir `id` a los datos mock de `mockPositions` (ids 1, 2, 3) o reemplazar por llamada a API real
- [x] 3.3 Importar `useNavigate` de `react-router-dom` y añadir `onClick={() => navigate(\`/positions/${position.id}\`)}` al botón "Ver proceso"

## 4. Componente PositionDetail

- [x] 4.1 Crear `frontend/src/components/PositionDetail.tsx` con `useParams` para leer el `:id` de la URL
- [x] 4.2 Implementar la carga en paralelo con `Promise.all([getInterviewFlow(id), getCandidatesByPosition(id)])` en un `useEffect`
- [x] 4.3 Ordenar `interviewSteps` por `orderIndex` ascendente antes de renderizar
- [x] 4.4 Renderizar la cabecera: botón de volver (`← Volver` con `useNavigate('/positions')`, `aria-label="Volver al listado"`) y título de la posición (`positionName`)
- [x] 4.5 Renderizar las columnas: una por `interviewStep`, con el nombre de la fase como encabezado
- [x] 4.6 Renderizar las tarjetas: para cada columna, filtrar `candidates` donde `candidate.currentInterviewStep === step.name` y mostrar `fullName` y círculos de puntuación
- [x] 4.7 Implementar la puntuación visual: `Array.from({ length: Math.round(averageScore) })` → círculos verdes; si `averageScore === 0`, mostrar "Sin puntuación"
- [x] 4.8 Implementar estado de carga: mostrar spinner/skeleton mientras `Promise.all` está pendiente
- [x] 4.9 Implementar estado de error: mostrar mensaje y enlace a `/positions` si cualquiera de las llamadas falla
- [x] 4.10 Implementar mensaje vacío si `interviewSteps` está vacío: "Este proceso no tiene fases configuradas"

## 5. Responsive

- [x] 5.1 Usar `Row` + `Col` de React Bootstrap sin clase `md` fija, o `Col xs={12} md={...}` para que en móvil cada columna ocupe el 100% del ancho
- [x] 5.2 Añadir `overflow-x: auto` al contenedor del kanban para soportar muchas fases en escritorio sin romper el layout

## 6. Verificación

- [x] 6.1 Arrancar backend (`cd backend && npm run dev`) y frontend (`cd frontend && npm start`) y verificar que `/positions` carga sin errores
- [x] 6.2 Hacer clic en "Ver proceso" de una posición y verificar que navega a `/positions/:id` y muestra el kanban con datos reales
- [x] 6.3 Verificar en DevTools (móvil simulado < 768 px) que las columnas se apilan verticalmente
- [x] 6.4 Verificar que el botón de volver navega a `/positions`
- [x] 6.5 Ejecutar tests de backend: `cd backend && npm test` — todos deben pasar sin regresiones
