# Drag & Drop: Cambio de fase de candidato en el Kanban

**Fecha:** 2026-05-25  
**Tipo:** Feature — Frontend (endpoint de backend ya implementado)  
**Prioridad:** Alta  
**Depende de:** `20260525-kanban-candidatos-por-posicion.md` (kanban ya implementado)

---

## Historia de usuario

**Como** reclutador,  
**quiero** arrastrar la tarjeta de un candidato de una columna a otra en el tablero Kanban,  
**para** actualizar su fase en el proceso de entrevista sin salir de la vista ni navegar a formularios adicionales.

---

## Contexto técnico

El kanban (`PositionDetail.tsx`) y el servicio (`positionService.ts`) ya están implementados. El endpoint de backend también existe. El trabajo es **solo frontend**: añadir la capacidad de arrastre y la llamada al endpoint.

### Endpoint disponible

```
PUT /candidates/:id/stage
```

> **Importante:** en `backend/src/routes/candidateRoutes.ts` la ruta está registrada como `router.put('/:id', ...)`, y el router se monta en `app.use('/candidates', candidateRoutes)` en `index.ts`.  
> URL completa: `http://localhost:3010/candidates/:candidateId`

**Parámetro de ruta:**
- `:id` → `candidate.id` (el `id` del candidato, no el `applicationId`)

**Payload (ambos campos como string en la petición):**
```json
{
  "applicationId": "1",
  "currentInterviewStep": "3"
}
```

> `currentInterviewStep` es el **ID numérico** del `InterviewStep` destino (campo `step.id` del array `interviewSteps`), **no el nombre**. El frontend ya tiene este dato en el estado `steps`.

**Respuesta exitosa (200):**
```json
{
  "message": "Candidate stage updated successfully",
  "data": {
    "id": 1,
    "positionId": 1,
    "candidateId": 1,
    "applicationDate": "2024-06-04T13:34:58.304Z",
    "currentInterviewStep": 3,
    "notes": null,
    "interviews": []
  }
}
```

**Respuesta de error (404) — aplicación no encontrada:**
```json
{ "message": "Application not found", "error": "Error: Application not found" }
```

**Respuesta de error (400) — parámetros inválidos:**
```json
{ "error": "Invalid currentInterviewStep format" }
```

---

## Modelo de datos relevante

```
Application
  id                   Int   (applicationId en el frontend)
  candidateId          Int   (candidate.id en el frontend)
  currentInterviewStep Int   (FK → InterviewStep.id)

InterviewStep
  id         Int
  name       String  (ej. "Technical Interview")
  orderIndex Int
```

La interfaz `Candidate` en `positionService.ts` expone `currentInterviewStep` como **nombre** (string) para hacer el join visual, pero la llamada al API necesita el **ID** del `InterviewStep` destino, que está disponible en el estado `steps` de `PositionDetail.tsx`.

---

## Diseño de la interacción

```
┌──────────────────┐      arrastre       ┌──────────────────────┐
│ Initial Screening│  ─────────────────► │ Technical Interview  │
│                  │                     │                      │
│ ┌──────────────┐ │                     │ ┌──────────────────┐ │
│ │ Jane Smith   │ │   drag card over    │ │ Jane Smith  [NEW] │ │
│ │ ● ● ● ●      │ │   drop on column   │ │ ● ● ● ●          │ │
│ └──────────────┘ │                     │ └──────────────────┘ │
└──────────────────┘                     └──────────────────────┘
```

- La tarjeta se vuelve semitransparente mientras se arrastra (`opacity: 0.5`).
- La columna destino se resalta con un borde cuando recibe el `dragover`.
- La actualización de la UI es **optimista**: la tarjeta aparece en la columna destino antes de que la API confirme el cambio.
- Si la API devuelve error, la tarjeta vuelve a su columna original y se muestra un mensaje de error.

---

## Archivos a modificar

### Solo modificar (no crear nuevos)

| Archivo | Cambio |
|---|---|
| `frontend/src/services/positionService.ts` | Añadir función `updateCandidateStage` y los tipos necesarios |
| `frontend/src/components/PositionDetail.tsx` | Añadir lógica drag & drop: eventos, estado optimista, rollback |

### Tests e2e

| Archivo | Cambio |
|---|---|
| `frontend/e2e/position-kanban.spec.ts` | Añadir suite `'Drag & Drop — cambio de fase'` |

---

## Especificación de implementación

### 1. `frontend/src/services/positionService.ts` — añadir función

```typescript
export interface UpdateStagePayload {
  applicationId: string;
  currentInterviewStep: string;
}

export interface UpdateStageResponse {
  message: string;
  data: {
    id: number;
    positionId: number;
    candidateId: number;
    applicationDate: string;
    currentInterviewStep: number;
    notes: string | null;
    interviews: unknown[];
  };
}

export const updateCandidateStage = async (
  candidateId: number,
  applicationId: number,
  newInterviewStepId: number
): Promise<UpdateStageResponse> => {
  const res = await fetch(`${BASE_URL}/candidates/${candidateId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      applicationId: String(applicationId),
      currentInterviewStep: String(newInterviewStepId),
    }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Error al actualizar la fase del candidato');
  }
  return res.json();
};
```

### 2. `frontend/src/components/PositionDetail.tsx` — cambios necesarios

**Estado nuevo a añadir:**

```typescript
const [draggedCandidate, setDraggedCandidate] = useState<Candidate | null>(null);
const [dragError, setDragError] = useState<string | null>(null);
```

**Handlers a implementar:**

```typescript
const handleDragStart = (candidate: Candidate) => {
  setDraggedCandidate(candidate);
  setDragError(null);
};

const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
  e.preventDefault(); // Necesario para permitir el drop
};

const handleDrop = async (e: React.DragEvent<HTMLDivElement>, targetStep: InterviewStep) => {
  e.preventDefault();
  if (!draggedCandidate) return;
  if (draggedCandidate.currentInterviewStep === targetStep.name) {
    setDraggedCandidate(null);
    return; // Misma columna, no hacer nada
  }

  // Guardar estado anterior para rollback
  const previousCandidates = [...candidates];
  const previousStepName = draggedCandidate.currentInterviewStep;

  // Actualización optimista
  setCandidates(prev =>
    prev.map(c =>
      c.applicationId === draggedCandidate.applicationId
        ? { ...c, currentInterviewStep: targetStep.name }
        : c
    )
  );
  setDraggedCandidate(null);

  try {
    await updateCandidateStage(
      draggedCandidate.id,
      draggedCandidate.applicationId,
      targetStep.id
    );
  } catch (err) {
    // Rollback en error
    setCandidates(previousCandidates);
    setDragError(err instanceof Error ? err.message : 'Error al mover el candidato');
  }
};
```

**Cambios en el JSX:**

- En la `Card` del candidato: añadir `draggable`, `onDragStart`, `aria-grabbed`, y `style` condicional para opacidad.
- En el `div` de la columna: añadir `onDragOver`, `onDrop`, y un `data-testid` o `data-step-id` para los tests.
- Mostrar `dragError` en un banner de error (puede ser la misma variable `error` del estado existente, o una alerta temporal).

**Atributos HTML5 DnD necesarios:**

```tsx
// Tarjeta (Card)
draggable
onDragStart={() => handleDragStart(candidate)}
style={{ opacity: draggedCandidate?.applicationId === candidate.applicationId ? 0.5 : 1, cursor: 'grab' }}
aria-grabbed={draggedCandidate?.applicationId === candidate.applicationId}

// Columna (div contenedor)
onDragOver={handleDragOver}
onDrop={(e) => handleDrop(e, step)}
data-testid={`column-${step.id}`}
```

> **Sin dependencias nuevas:** se usa el HTML5 Drag and Drop API nativo. No instalar `react-beautiful-dnd` ni `@dnd-kit/core`.

---

## Comportamiento ante errores y casos borde

| Caso | Comportamiento esperado |
|---|---|
| Soltar en la misma columna | No llama al API, no cambia nada |
| Error 404 (aplicación no encontrada) | Rollback al estado anterior + mensaje de error |
| Error 400 (parámetro inválido) | Rollback + mensaje de error |
| Error de red (fetch falla) | Rollback + mensaje "Error al mover el candidato" |
| Drag iniciado y cancelado (Escape / soltar fuera) | `draggedCandidate` se limpia en `onDragEnd` |
| Múltiples candidatos en la misma columna | Solo se mueve la tarjeta arrastrada |

---

## Definición de Terminado (DoD)

- [ ] Arrastrar una tarjeta de candidato de una columna a otra la mueve visualmente de forma inmediata (actualización optimista).
- [ ] La llamada `PUT /candidates/:id` se ejecuta correctamente con `applicationId` y `currentInterviewStep` (step ID) en el payload.
- [ ] Si el API devuelve error, la tarjeta vuelve a su columna original y aparece un mensaje de error visible.
- [ ] Soltar la tarjeta en la misma columna no llama al API.
- [ ] La tarjeta arrastrada muestra `opacity: 0.5` mientras está en vuelo.
- [ ] La columna destino da feedback visual durante el `dragover`.
- [ ] El código TypeScript compila sin errores (`npm run build` en `frontend/`).
- [ ] Los tests e2e de drag & drop pasan (ver sección Tests).
- [ ] Los tests e2e existentes de la suite kanban siguen pasando sin regresiones.
- [ ] Los tests unitarios de backend existentes siguen pasando (`npm test` en `backend/`).

---

## Requisitos no funcionales

- **Sin dependencias nuevas:** usar HTML5 Drag and Drop API nativo; no añadir librerías de DnD.
- **TypeScript estricto:** añadir tipos para los parámetros y respuesta del nuevo servicio.
- **Accesibilidad mínima:** añadir `aria-grabbed` a las tarjetas arrastradas y `aria-dropeffect="move"` a las columnas destino.
- **UX:** el cursor sobre las tarjetas debe ser `grab` / `grabbing`. La columna que recibe el arrastre debe cambiar de estilo visualmente.
- **Rollback visible:** el mensaje de error debe ser claro y desaparecer tras un tiempo razonable (o al siguiente drag exitoso).

---

## Pruebas e2e (Playwright)

### Suite a añadir en `frontend/e2e/position-kanban.spec.ts`

Playwright soporta drag & drop con `page.dragAndDrop(source, target)`.

```typescript
test.describe('Drag & Drop — cambio de fase', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/positions/1');
    await expect(page.locator('h2')).not.toBeEmpty({ timeout: 10000 });
  });

  test('arrastrar candidato a otra columna lo mueve visualmente', async ({ page }) => {
    // Carlos García está en "Initial Screening" (columna 0)
    const sourceCard = page.locator('.bg-light.rounded').nth(0).locator('.card').filter({ hasText: 'Carlos García' });
    const targetColumn = page.locator('[data-testid="column-2"]'); // Technical Interview

    await sourceCard.dragTo(targetColumn);

    // Verificar que la tarjeta ya no está en la columna origen
    const initialCol = page.locator('.bg-light.rounded').nth(0);
    await expect(initialCol.locator('.card')).not.toContainText('Carlos García');

    // Verificar que la tarjeta está en la columna destino
    const techCol = page.locator('.bg-light.rounded').nth(1);
    await expect(techCol.locator('.card')).toContainText('Carlos García');
  });

  test('arrastrar a la misma columna no llama al API (sin cambio visual)', async ({ page }) => {
    // Jane Smith ya está en Technical Interview (columna 1)
    const sourceCard = page.locator('.bg-light.rounded').nth(1).locator('.card').filter({ hasText: 'Jane Smith' });
    const sameColumn = page.locator('.bg-light.rounded').nth(1);

    // Interceptar llamadas a la API
    let apiCallMade = false;
    await page.route('**/candidates/**', () => { apiCallMade = true; });

    await sourceCard.dragTo(sameColumn);

    expect(apiCallMade).toBe(false);

    // La tarjeta sigue en la misma columna
    await expect(sameColumn.locator('.card')).toContainText('Jane Smith');
  });

  test('en error de API la tarjeta vuelve a la columna original', async ({ page }) => {
    // Mockear el API para que falle
    await page.route('**/candidates/**', route =>
      route.fulfill({ status: 404, body: JSON.stringify({ message: 'Application not found' }) })
    );

    const sourceCard = page.locator('.bg-light.rounded').nth(0).locator('.card').filter({ hasText: 'Carlos García' });
    const targetColumn = page.locator('[data-testid="column-2"]');

    await sourceCard.dragTo(targetColumn);

    // Esperar rollback: la tarjeta vuelve a Initial Screening
    const initialCol = page.locator('.bg-light.rounded').nth(0);
    await expect(initialCol.locator('.card')).toContainText('Carlos García', { timeout: 5000 });

    // Debe aparecer un mensaje de error
    await expect(page.locator('.text-danger, [role="alert"]')).toBeVisible();
  });
});
```

### Consideraciones para los tests e2e

- Los tests de drag requieren que la posición con `id=1` tenga los candidatos de datos de prueba (`Carlos García`, `Jane Smith`, `John Doe`). Si se usa una BD de test, verificar el seed.
- Añadir `data-testid="column-{step.id}"` al `div` de cada columna en `PositionDetail.tsx` para que los selectores de test sean robustos.
- En entornos CI, Playwright puede necesitar configuración adicional para drag & drop en Chromium headless.

---

## Fuera de alcance

- Animaciones CSS durante el arrastre (solo opacidad básica).
- Restricciones de negocio sobre qué fases puede saltar un candidato.
- Reordenación de candidatos dentro de la misma columna.
- Soporte táctil (mobile drag).
