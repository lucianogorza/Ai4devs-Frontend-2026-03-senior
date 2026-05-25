### Requirement: Navegación a la vista kanban
El sistema SHALL navegar a `/positions/:id` cuando el usuario hace clic en "Ver proceso" desde el listado de posiciones, donde `:id` es el identificador numérico de la posición.

#### Scenario: Clic en "Ver proceso"
- **WHEN** el usuario hace clic en el botón "Ver proceso" de una posición con id `3`
- **THEN** el navegador muestra la URL `/positions/3` y renderiza la vista kanban de esa posición

### Requirement: Cabecera con título y navegación de vuelta
La página `/positions/:id` SHALL mostrar el nombre de la posición en la cabecera y un control de navegación que permita volver al listado `/positions`.

#### Scenario: Título de posición visible
- **WHEN** el usuario carga `/positions/1`
- **THEN** la cabecera muestra el `positionName` devuelto por `GET /position/1/interviewflow`

#### Scenario: Volver al listado
- **WHEN** el usuario hace clic en la flecha/botón de volver
- **THEN** el navegador navega a `/positions`

### Requirement: Columnas dinámicas por fase del proceso
La vista kanban SHALL renderizar exactamente tantas columnas como `interviewSteps` devuelva el endpoint `GET /position/:id/interviewflow`, ordenadas por `orderIndex` ascendente.

#### Scenario: Columnas según las fases
- **WHEN** el endpoint devuelve 4 fases con `orderIndex` 1, 2, 3, 4
- **THEN** se renderizan 4 columnas en ese orden, cada una con el nombre de la fase como encabezado

#### Scenario: Posición sin fases configuradas
- **WHEN** `interviewSteps` está vacío
- **THEN** se muestra el mensaje "Este proceso no tiene fases configuradas" en lugar del tablero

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

### Requirement: Columnas del kanban como zonas de drop
Las columnas del kanban SHALL aceptar el evento `drop` de tarjetas de candidato y SHALL añadir el atributo `data-testid="column-{step.id}"` para soportar selectores de tests automatizados.

#### Scenario: Columna acepta drop
- **WHEN** el reclutador arrastra una tarjeta sobre cualquier columna del kanban
- **THEN** la columna cancela el comportamiento por defecto del navegador (`preventDefault`) permitiendo el drop

#### Scenario: Atributo data-testid en columnas
- **WHEN** se renderiza el kanban con `N` fases
- **THEN** cada columna tiene `data-testid="column-{step.id}"` con el `id` numérico de su `InterviewStep`

### Requirement: Diseño responsive
La vista kanban SHALL adaptarse a pantallas móviles mostrando las columnas apiladas verticalmente al 100% del ancho cuando el viewport es inferior a 768 px.

#### Scenario: Vista en escritorio
- **WHEN** el viewport es >= 768 px
- **THEN** las columnas se muestran en disposición horizontal

#### Scenario: Vista en móvil
- **WHEN** el viewport es < 768 px
- **THEN** cada columna ocupa el 100% del ancho y se apila verticalmente

### Requirement: Estados de carga y error
La vista SHALL mostrar feedback visual durante la carga de datos y un mensaje de error si alguno de los endpoints falla.

#### Scenario: Estado de carga inicial
- **WHEN** la página carga y las llamadas a la API están en curso
- **THEN** se muestra un indicador de carga (spinner o skeleton)

#### Scenario: Error de red o posición no encontrada
- **WHEN** cualquiera de las dos llamadas a la API falla
- **THEN** se muestra un mensaje de error y un enlace/botón para volver a `/positions`
