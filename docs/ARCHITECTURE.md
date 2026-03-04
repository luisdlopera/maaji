# Architecture (DDD-lite)

## Capas

### Domain
Contiene reglas puras y reutilizables sin dependencias de infraestructura.

- `apps/catalog/domain/enums.py`: choices de negocio.
- `apps/catalog/domain/constants.py`: longitudes y constantes.
- `apps/catalog/domain/services/code_generator.py`: generación de códigos candidatos.
- `apps/catalog/domain/policies/initial_values.py`: políticas de valores iniciales.
- `apps/catalog/domain/calculators/product_cost.py`: suma pura de costos.

### Services (Application Layer)
Orquesta casos de uso, reglas transversales y persistencia a través de ORM.

- `apps/catalog/services/*`
- Crea/actualiza agregados (`Folder`, `Collection`, `Product`, `Material`).
- Resuelve actor -> `created_by`.
- Encola recálculo asíncrono al cambiar `Material.unit_value`.
- Gestiona tracking de tareas (`TaskRun`).

### Infrastructure
Adaptadores técnicos: Celery tasks, señales de Celery y Redis/Broker.

- `apps/catalog/infrastructure/tasks.py`: task Celery que delega al service.
- `apps/catalog/infrastructure/celery_signals.py`: `task_prerun`, `task_postrun`, `task_failure`.
- `config/celery.py`: bootstrap Celery.

### Interfaces (REST)
Capa HTTP delgada (DRF), sin lógica de negocio compleja.

- `apps/catalog/interfaces/serializers.py`: validación y serialización.
- `apps/catalog/interfaces/views.py`: ViewSets y endpoints de monitoreo.
- `apps/catalog/interfaces/urls.py`: rutas `/api/*`.

Regla: validación/serialización en serializers y delegación a services en views. No se implementa negocio en interfaces.

### Signals
Señales Django mínimas y delegación.

- `apps/catalog/signals/m2m.py`: al cambiar `Product.materials` delega a `update_product_cost`.

Regla: signals no contienen lógica de negocio pesada.

## Flujo clave: update material -> enqueue task -> worker -> batches -> persist

1. Cliente llama `PATCH /api/materials/{id}/` con nuevo `unit_value`.
2. `interfaces/views.py` delega en `services.update_material(...)`.
3. `material_service.update_material` compara `old_unit_value` vs `new_unit_value`.
4. Si cambió:
   - encola tarea con `request_recalc_for_material(material_id)`
   - registra `TaskRun` en estado `QUEUED`
   - retorna header `X-Recalc-Task-Id`
5. Worker Celery ejecuta `recalc_products_for_material_task`.
6. `recalculation_service.recalc_products_for_material`:
   - obtiene IDs asociados en stream ORM
   - procesa en chunks de 500
   - por batch: transacción + `annotate(Sum)` + `bulk_update` de `production_cost`
   - logging de inicio, batch y fin
7. Señales Celery actualizan `TaskRun`:
   - `STARTED` en `task_prerun`
   - `SUCCESS` en `task_postrun`
   - `FAILURE` en `task_failure`
8. Monitoreo en tiempo real:
   - Flower: estado de tareas
   - `GET /api/tasks/recent`: historial persistido

## Endpoints de monitoreo

- `GET /api/health`: DB + Redis.
- `GET /api/celery/health`: broker reachable + inspect ping (si viable).
- `GET /api/tasks/recent?limit=20`: últimas ejecuciones en DB.

## Decisiones de diseño

- Dominio puro no conoce ORM ni Celery.
- Services concentran orquestación y reglas transversales.
- Infrastructure encapsula detalles de ejecución asíncrona.
- Interfaces y signals permanecen delgados para facilitar evolución y testeo.
- El recálculo masivo evita N+1 y evita cargar todo en memoria.
