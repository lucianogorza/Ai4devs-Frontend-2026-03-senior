## MODIFIED Requirements

### Requirement: Tarjetas de candidato con nombre y puntuación
Cada candidato SHALL aparecer como tarjeta en la columna cuya fase coincida con `currentInterviewStep`, mostrando su nombre completo y su puntuación media como círculos verdes. Las tarjetas SHALL ser arrastrables (`draggable`) para permitir el cambio de fase mediante drag & drop.

#### Scenario: Candidato en la columna correcta
- **WHEN** un candidato tiene `currentInterviewStep: "Technical Interview"`
- **THEN** su tarjeta aparece en la columna "Technical Interview" y no en ninguna otra

#### Scenario: Puntuación visual con círculos
- **WHEN** un candidato tiene `averageScore: 4`
- **THEN** su tarjeta muestra 4 círculos verdes

#### Scenario: Candidato sin puntuación
- **WHEN** un candidato tiene `averageScore: 0`
- **THEN** su tarjeta no muestra círculos (o muestra "Sin puntuación")

#### Scenario: Columna sin candidatos
- **WHEN** una fase no tiene candidatos asignados
- **THEN** la columna se muestra vacía sin tarjetas

#### Scenario: Cursor sobre tarjeta draggable
- **WHEN** el reclutador pasa el cursor sobre cualquier tarjeta de candidato
- **THEN** el cursor cambia a `grab` indicando que la tarjeta es arrastrable

## ADDED Requirements

### Requirement: Columnas del kanban como zonas de drop
Las columnas del kanban SHALL aceptar el evento `drop` de tarjetas de candidato y SHALL añadir el atributo `data-testid="column-{step.id}"` para soportar selectores de tests automatizados.

#### Scenario: Columna acepta drop
- **WHEN** el reclutador arrastra una tarjeta sobre cualquier columna del kanban
- **THEN** la columna cancela el comportamiento por defecto del navegador (`preventDefault`) permitiendo el drop

#### Scenario: Atributo data-testid en columnas
- **WHEN** se renderiza el kanban con `N` fases
- **THEN** cada columna tiene `data-testid="column-{step.id}"` con el `id` numérico de su `InterviewStep`
