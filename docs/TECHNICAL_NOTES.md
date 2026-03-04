# Technical Notes

## Catalog - Políticas de valores iniciales (DDD-lite)

Se implementaron políticas de dominio para valores iniciales aleatorios en creación:

- `apps/catalog/domain/policies/initial_values.py`
  - `initial_stock() -> int` (1..100)
  - `initial_material_value() -> Decimal` (500..5000)
  - `initial_material_quantity() -> int` (0..100)

### Regla de aplicación

- Solo aplica en **creación**.
- Si el cliente envía valor explícito, se respeta.
- Si el campo viene vacío en creación, el Service Layer aplica la política:
  - `create_product(...)` usa `initial_stock()` si `stock` no viene.
  - `create_material(...)` usa `initial_material_value()` y `initial_material_quantity()` si no vienen.

### Ubicación por capas (DDD-lite)

- **Domain (`domain/policies`)**: define reglas puras del negocio (rangos y forma de inicialización), sin depender de ORM/DRF.
- **Service Layer (`services`)**: decide cuándo aplicar esas políticas dentro de los casos de uso de creación.

### Testabilidad

- Las pruebas usan `mock` sobre `random` o sobre funciones de política para hacer los escenarios determinísticos.
- Cobertura agregada en `apps/catalog/tests/test_initial_values.py`.

## Catalog - production_cost persistente (DDD-lite)

Se implementó cálculo de costo con separación explícita entre dominio puro e infraestructura ORM:

- `apps/catalog/domain/calculators/product_cost.py`
  - `calculate_cost(material_values: list[Decimal]) -> Decimal`
  - función pura: solo suma, no consulta DB.
- `apps/catalog/services/cost_service.py`
  - `calculate_product_cost(product_id) -> Decimal`
  - `update_product_cost(product_id) -> None`
  - consulta ORM y persiste `production_cost`.

### Integración por señal M2M

- `apps/catalog/signals/m2m.py`
  - escucha `m2m_changed` de `Product.materials`.
  - en `post_add`, `post_remove`, `post_clear` llama solo `update_product_cost(product_id)`.

No se define lógica de negocio en signals: la señal solo orquesta delegando al Service Layer.

### Rationale DDD-lite

- La suma pura vive en dominio porque es una regla de negocio independiente de infraestructura.
- El acceso a ORM y persistencia vive en services porque depende de detalles de datos y transacciones.
- Esta separación mejora testabilidad, permite unit tests rápidos del dominio y mantiene acoplamiento bajo en la capa de interfaces/señales.

### Cobertura

- `apps/catalog/tests/test_product_cost.py`
  - suma exacta de `Decimal`.
  - recálculo al remover/limpiar materiales.
  - persistencia de `production_cost` en DB.

## Catalog - recálculo asíncrono por cambio de `Material.unit_value`

Se implementó propagación asíncrona para escenarios de alto volumen (10,000+ productos) sin bloquear HTTP:

- `apps/catalog/services/recalculation_service.py`
  - `request_recalc_for_material(material_id) -> task_id`
  - `recalc_products_for_material(material_id) -> None` (batch size 500)
- `apps/catalog/infrastructure/tasks.py`
  - task Celery `recalc_products_for_material` que delega al service layer.

### Trigger de negocio

- `material_service.update_material(...)` compara `old_unit_value` vs `new_unit_value`.
- Solo cuando cambia se encola tarea asíncrona con `request_recalc_for_material`.
- No se usa lógica pesada en signals para este caso.

### Señales

- `signals/m2m.py` se mantiene delgada: solo delega en `update_product_cost`.

### Observabilidad

- Se loguea inicio/fin y progreso por batch en servicio de recálculo.
- `request_recalc_for_material` retorna `task_id`.
- `material` update expone `X-Recalc-Task-Id` cuando se encola tarea.

### Cobertura mínima solicitada

- `apps/catalog/tests/test_recalculation_service.py`
  - valida que el encolado solo ocurre cuando `unit_value` cambia.
  - valida retorno de `task_id` desde el request service.
