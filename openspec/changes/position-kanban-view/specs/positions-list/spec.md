## MODIFIED Requirements

### Requirement: Botón "Ver proceso" operativo con navegación
El botón "Ver proceso" de cada tarjeta de posición SHALL navegar a `/positions/:id` usando el identificador real de la posición. El tipo `Position` SHALL incluir el campo `id: number`.

#### Scenario: Navegación al pulsar "Ver proceso"
- **WHEN** el usuario pulsa "Ver proceso" en una posición con id `2`
- **THEN** el navegador navega a `/positions/2`

#### Scenario: Tipo Position incluye id
- **WHEN** se renderiza el listado de posiciones
- **THEN** cada posición dispone de un `id` numérico que identifica la posición en el backend

## ADDED Requirements

### Requirement: Datos de posiciones desde API real
El listado de posiciones SHALL obtener los datos desde la API del backend en lugar de usar datos mock. En caso de error de carga, SHALL mostrar un mensaje de error.

#### Scenario: Carga exitosa de posiciones
- **WHEN** el componente monta y la API responde correctamente
- **THEN** se muestran las posiciones reales devueltas por el backend

#### Scenario: Error al cargar posiciones
- **WHEN** la llamada a la API falla
- **THEN** se muestra un mensaje de error al usuario
