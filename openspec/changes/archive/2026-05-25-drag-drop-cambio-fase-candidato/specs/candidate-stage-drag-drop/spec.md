## ADDED Requirements

### Requirement: Arrastrar tarjeta de candidato a otra columna
El sistema SHALL permitir al reclutador arrastrar la tarjeta de un candidato desde su columna actual hasta cualquier otra columna del kanban para cambiar la fase del candidato en el proceso de entrevista.

#### Scenario: Inicio del arrastre
- **WHEN** el reclutador comienza a arrastrar una tarjeta de candidato
- **THEN** la tarjeta arrastrada muestra opacidad reducida (`opacity: 0.5`) y el cursor cambia a `grabbing`

#### Scenario: Columna destino recibe feedback visual
- **WHEN** el reclutador arrastra una tarjeta sobre una columna distinta a la de origen
- **THEN** la columna destino muestra un indicador visual de zona de drop activa (ej. borde resaltado)

#### Scenario: Actualización optimista al soltar en columna diferente
- **WHEN** el reclutador suelta la tarjeta en una columna diferente a la de origen
- **THEN** la tarjeta se mueve inmediatamente a la columna destino en la UI sin esperar la respuesta del API

#### Scenario: Llamada al API tras el drop
- **WHEN** el reclutador suelta la tarjeta en una columna diferente
- **THEN** el sistema llama a `PUT /candidates/:candidateId` con `applicationId` y el `id` del `InterviewStep` de la columna destino como `currentInterviewStep`

#### Scenario: Rollback en error del API
- **WHEN** la llamada `PUT /candidates/:candidateId` devuelve error (4xx o 5xx)
- **THEN** la tarjeta vuelve a su columna original y se muestra un mensaje de error visible al reclutador

### Requirement: No llamar al API al soltar en la misma columna
El sistema SHALL ignorar el evento de drop cuando el candidato se suelta en la misma columna de origen, sin llamar al API ni modificar el estado.

#### Scenario: Drop en la misma columna
- **WHEN** el reclutador suelta la tarjeta en la misma columna donde estaba
- **THEN** no se realiza ninguna llamada a `PUT /candidates/:candidateId` y la UI no cambia

### Requirement: Cancelación del arrastre
El sistema SHALL limpiar el estado de arrastre cuando el reclutador cancela la operación (tecla Escape o soltar fuera de una zona de drop válida).

#### Scenario: Cancelación por Escape o drop inválido
- **WHEN** el reclutador cancela el arrastre (Escape o suelta fuera de una columna)
- **THEN** la tarjeta vuelve a su posición original sin llamar al API y sin modificar el estado local
