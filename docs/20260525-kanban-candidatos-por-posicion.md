# Vista Kanban de candidatos por posición

**Fecha:** 2026-05-25  
**Tipo:** Feature — Frontend (con backend existente)  
**Prioridad:** Media  

---

## Historia de usuario

**Como** reclutador,  
**quiero** hacer clic en "Ver proceso" desde el listado de posiciones y ver un tablero Kanban con los candidatos organizados por fase del proceso de contratación,  
**para** tener una visión global del estado de cada candidato sin entrar en cada uno individualmente.

---

## Contexto técnico

Los dos endpoints de backend ya están **implementados y funcionando**. El trabajo es íntegramente de **frontend**.

### ⚠️ Discrepancia importante: URL real del backend

El enunciado menciona `/positions/:id/interviewFlow`, pero el servidor registra las rutas en:

```
app.use('/position', positionRoutes)   // backend/src/index.ts:47
```

Las URLs reales son (base `http://localhost:3010`):

| Descripción | URL real |
|---|---|
| Fases del proceso | `GET /position/:id/interviewflow` |
| Candidatos en proceso | `GET /position/:id/candidates` |

> Nota: la ruta `interviewflow` está en **minúsculas** (ver `backend/src/routes/positionRoutes.ts:7`).

---

## Forma real de la respuesta de `/position/:id/interviewflow`

El controlador envuelve la respuesta del servicio bajo la clave `interviewFlow`:

```json
{
  "interviewFlow": {
    "positionName": "Senior backend engineer",
    "interviewFlow": {
      "id": 1,
      "description": "Standard development interview process",
      "interviewSteps": [
        { "id": 1, "interviewFlowId": 1, "interviewTypeId": 1, "name": "Initial Screening", "orderIndex": 1 },
        { "id": 2, "interviewFlowId": 1, "interviewTypeId": 2, "name": "Technical Interview", "orderIndex": 2 },
        { "id": 3, "interviewFlowId": 1, "interviewTypeId": 3, "name": "Manager Interview", "orderIndex": 3 }
      ]
    }
  }
}
```

En el frontend:
- Nombre de posición → `response.data.interviewFlow.positionName`
- Fases ordenadas → `response.data.interviewFlow.interviewFlow.interviewSteps` (ordenar por `orderIndex`)

## Forma de la respuesta de `/position/:id/candidates`

```json
[
  { "fullName": "Jane Smith",    "currentInterviewStep": "Technical Interview", "averageScore": 4, "applicationId": 1, "id": 2 },
  { "fullName": "Carlos García", "currentInterviewStep": "Initial Screening",   "averageScore": 0, "applicationId": 2, "id": 3 },
  { "fullName": "John Doe",      "currentInterviewStep": "Manager Interview",   "averageScore": 5, "applicationId": 3, "id": 1 }
]
```

El campo `currentInterviewStep` es el **nombre** de la fase (string), no el `id`. Úsalo para hacer el `join` con `interviewSteps[].name`.

---

## Diseño de la interfaz

Ver imagen adjunta al ticket. Resumen:

```
← Senior Backend Engineer Position

┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│ Initial Screening│  │Technical Interview│  │ Manager Interview│
│                  │  │                  │  │                  │
│ ┌──────────────┐ │  │ ┌──────────────┐ │  │ ┌──────────────┐ │
│ │ Jane Smith   │ │  │ │ John Doe     │ │  │ │              │ │
│ │ ● ● ● ●      │ │  │ │ ● ● ● ● ●   │ │  │ │              │ │
│ └──────────────┘ │  │ └──────────────┘ │  │ └──────────────┘ │
│ ┌──────────────┐ │  │                  │  │                  │
│ │ Carlos García│ │  │                  │  │                  │
│ │ (sin score)  │ │  │                  │  │                  │
│ └──────────────┘ │  │                  │  │                  │
└──────────────────┘  └──────────────────┘  └──────────────────┘
```

**Puntuación visual:** círculos verdes (`●`), uno por punto de `averageScore` (máx. 5). Si `averageScore === 0`, no mostrar círculos (o mostrar "Sin puntuación").

**Responsive:** en móvil, las columnas se apilan en vertical, cada una ocupando el 100% del ancho.

---

## Archivos a crear / modificar

### Crear

| Archivo | Descripción |
|---|---|
| `frontend/src/components/PositionDetail.tsx` | Página kanban (componente principal de esta historia) |
| `frontend/src/services/positionService.ts` | Llamadas HTTP a `/position/:id/...` |

### Modificar

| Archivo | Cambio |
|---|---|
| `frontend/src/App.tsx` | Añadir `BrowserRouter` + `Routes` con rutas `/positions` y `/positions/:id` |
| `frontend/src/components/Positions.tsx` | Añadir `id` al tipo `Position`, conectar datos reales vía `positionService`, y usar `useNavigate` en el botón "Ver proceso" |

> **Importante:** `axios` **no está instalado** en el frontend (`frontend/package.json` no lo incluye aunque `candidateService.js` lo importa). Usar `fetch` nativo, o ejecutar `npm install axios` en `frontend/` antes de usar el patrón existente de `candidateService.js`.

---

## Especificación de implementación

### 1. `frontend/src/services/positionService.ts`

```typescript
const BASE_URL = 'http://localhost:3010';

export interface InterviewStep {
  id: number;
  name: string;
  orderIndex: number;
}

export interface InterviewFlowResponse {
  positionName: string;
  interviewFlow: {
    id: number;
    description: string;
    interviewSteps: InterviewStep[];
  };
}

export interface Candidate {
  fullName: string;
  currentInterviewStep: string;
  averageScore: number;
  applicationId: number;
  id: number;
}

export const getInterviewFlow = async (positionId: string): Promise<InterviewFlowResponse> => {
  const res = await fetch(`${BASE_URL}/position/${positionId}/interviewflow`);
  if (!res.ok) throw new Error('Error al obtener el flujo de entrevistas');
  const data = await res.json();
  return data.interviewFlow; // Desenvuelve el nivel extra
};

export const getCandidatesByPosition = async (positionId: string): Promise<Candidate[]> => {
  const res = await fetch(`${BASE_URL}/position/${positionId}/candidates`);
  if (!res.ok) throw new Error('Error al obtener los candidatos');
  return res.json();
};
```

### 2. `frontend/src/components/PositionDetail.tsx` — estructura clave

```tsx
// Obtener :id de useParams()
// Llamar en paralelo: getInterviewFlow(id) y getCandidatesByPosition(id)
// Ordenar interviewSteps por orderIndex
// Para cada step, filtrar candidates donde candidate.currentInterviewStep === step.name
// Renderizar columna por step; dentro, tarjeta por candidato
```

**Gestión de estados:** loading, error, y datos cargados.

**Puntuación:** `Array.from({ length: Math.round(averageScore) }, (_, i) => <span key={i}>🟢</span>)` o círculos CSS.

### 3. `frontend/src/App.tsx` — routing con react-router-dom v6

```tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Positions from './components/Positions';
import PositionDetail from './components/PositionDetail';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/positions" element={<Positions />} />
        <Route path="/positions/:id" element={<PositionDetail />} />
        <Route path="/" element={<Positions />} />
      </Routes>
    </BrowserRouter>
  );
}
```

### 4. `frontend/src/components/Positions.tsx` — cambios necesarios

- Añadir `id: number` al tipo `Position`.
- Añadir `id` a `mockPositions` (o reemplazar por datos reales de API).
- Importar `useNavigate` y en el botón "Ver proceso": `onClick={() => navigate(\`/positions/${position.id}\`)}`.

### 5. Cabecera de `PositionDetail.tsx`

```tsx
import { useNavigate } from 'react-router-dom';
// ...
<button onClick={() => navigate('/positions')}>← Volver</button>
<h1>{positionName}</h1>
```

---

## Comportamiento ante errores y casos borde

| Caso | Comportamiento esperado |
|---|---|
| `positionId` no existe (404 del backend) | Mostrar mensaje "Posición no encontrada" con enlace para volver |
| Error de red | Mostrar mensaje de error genérico |
| Posición sin candidatos | Mostrar columnas vacías (sin tarjetas) |
| Posición sin fases (`interviewSteps` vacío) | Mostrar mensaje "Este proceso no tiene fases configuradas" |
| `averageScore === 0` | No renderizar círculos (o mostrar "Sin puntuación") |

---

## Definición de Terminado (DoD)

- [ ] El botón "Ver proceso" en `/positions` navega a `/positions/:id`.
- [ ] La página `/positions/:id` muestra el título de la posición en la cabecera.
- [ ] Existe una flecha/botón de volver que navega a `/positions`.
- [ ] Se renderizan tantas columnas como `interviewSteps` devuelva el API, ordenadas por `orderIndex`.
- [ ] Cada tarjeta muestra nombre completo y puntuación visual (círculos).
- [ ] Los candidatos aparecen en la columna cuyo nombre coincide con `currentInterviewStep`.
- [ ] En móvil (< 768 px), las columnas se muestran en vertical al 100% de ancho.
- [ ] Los estados de carga y error están cubiertos con feedback visual.
- [ ] El frontend arranca sin errores de compilación TypeScript.
- [ ] Los tests unitarios de backend existentes siguen pasando (`npm test` en `backend/`).

---

## Requisitos no funcionales

- **Sin dependencias nuevas** salvo que se instale `axios` de forma explícita; preferir `fetch` nativo para no alterar `package.json`.
- **TypeScript estricto:** definir interfaces para las respuestas del API (ver `positionService.ts` arriba).
- **Accesibilidad mínima:** el botón de volver debe tener `aria-label`; las tarjetas deben tener `role` y `aria-label` con el nombre del candidato.
- **Performance:** las dos llamadas al API (`interviewflow` y `candidates`) deben lanzarse en **paralelo** con `Promise.all`, no en secuencia.

---

## Pruebas

### Backend (ya existen, no modificar salvo regresión)

- `backend/src/application/services/positionService.test.ts` — cubre `getCandidatesByPositionService`.
- `backend/src/presentation/controllers/positionController.test.ts` — cubre `getCandidatesByPosition`.
- **Pendiente añadir:** test unitario para `getInterviewFlowByPosition` en `positionController.test.ts` (caso happy path y caso 404).

### Frontend (nuevos)

Crear `frontend/src/components/PositionDetail.test.tsx`:

| Test | Descripción |
|---|---|
| Render con datos | Dado mock de API, renderiza columnas con los nombres de fase correctos |
| Candidato en columna correcta | Jane Smith aparece en la columna "Technical Interview" |
| Puntuación visual | Un candidato con `averageScore: 4` muestra 4 círculos |
| Candidato sin puntuación | `averageScore: 0` no muestra círculos |
| Estado de carga | Muestra spinner/skeleton mientras carga |
| Estado de error | Muestra mensaje de error si la llamada falla |
| Botón volver | Navega a `/positions` al hacer clic |

> Usar `@testing-library/react` (ya instalado). Mockear `fetch` o `positionService` con `jest.mock`.  
> **Nota:** `frontend/package.json` referencia `jest.config.js` que no existe — crearlo antes de ejecutar `npm test` en frontend.

---

## Fuera de alcance (otras issues)

- Drag & drop de tarjetas entre columnas.
- Edición de candidatos o cambio manual de fase.
- Paginación de candidatos por columna.
