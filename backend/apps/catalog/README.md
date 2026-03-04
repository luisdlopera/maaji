# Catalog Domain (DDD-lite)

Este módulo implementa el modelado de la prueba técnica de Maaji usando Django ORM con separación DDD-lite:

- Persistencia ORM en `models.py`
- Reglas de dominio (choices y constantes) en `domain/`
- Casos de uso de aplicación en `services/`

## Estructura

```text
apps/catalog/
  admin.py
  models.py
  domain/
    __init__.py
    constants.py
    enums.py
  services/
    __init__.py
```

## Capa de dominio

### `domain/constants.py`
Centraliza longitudes máximas para evitar números mágicos en modelos/serializadores:

- `COLLECTION_NAME_MAX_LENGTH = 250`
- `MATERIAL_CODE_MAX_LENGTH = 20`
- `PRODUCT_CODE_MAX_LENGTH = 20`
- `MATERIAL_NAME_MAX_LENGTH = 100`
- `PRODUCT_NAME_MAX_LENGTH = 100`
- `DESCRIPTION_MAX_LENGTH = 250`
- `STATUS_MAX_LENGTH = 20`
- `TYPE_MAX_LENGTH = 20`
- `UNIT_MAX_LENGTH = 5`

### `domain/enums.py`
Define choices reutilizables para no regar strings:

- `CollectionStatus`: `ACTIVA`, `INACTIVA`
- `ProductStatus`: `ACTIVOS`, `INACTIVOS`, `DISEÑO`
- `ProductType`: `Pantalonetas`, `Camisas`, `Sombreros`, `Zapatos`
- `MaterialType`: `Insumos`, `Consumibles`, `Telas`, `Hilos`, `Marquillas`
- `UnitMeasure`: `UND`, `m`, `kg`

### `domain/services/code_generator.py`
Domain Service para generar códigos candidatos (sin infraestructura):

- `generate_product_code()` => `PT` + 18 caracteres (longitud total 20)
- `generate_material_code()` => `MT` + 18 caracteres (longitud total 20)

Este servicio no consulta DB ni conoce ORM.

## Persistencia (`models.py`)

Modelos implementados:

- `Folder`
- `Collection` (FK a `Folder`)
- `Material`
- `Product` (FK a `Collection`)
- `ProductMaterial` (tabla puente)

Relaciones:

- `Product.materials = ManyToMany(Material, through='ProductMaterial')`
- Restricción de unicidad en `ProductMaterial` por `("product", "material")`

Reglas de datos clave:

- `created_at` en todos (`auto_now_add=True`)
- `updated_at` en `Material` y `Product` (`auto_now=True`)
- `created_by` en todos como FK nullable a `User`
- Generación de códigos únicos en `Material` (`MT...`) y `Product` (`PT...`)
- `Material.is_available` derivado automáticamente (`quantity > 0`)
- `Product.recalculate_cost()` suma `unit_value` de materiales asociados

## Casos de uso (`services/__init__.py`)

Se expone una API de aplicación para creación/edición, preparada para ser consumida por DRF, comandos o tareas:

- `create_folder`, `update_folder`
- `create_collection`, `update_collection`
- `create_material`, `update_material`
- `create_product`, `update_product`

Todos los casos de uso son transaccionales (`@transaction.atomic`) y encapsulan reglas de escritura.

## Servicios de código único (Application Layer)

### `services/code_service.py`

Garantiza unicidad en infraestructura (ORM/DB) con retry acotado:

- `ensure_unique_product_code()`
- `ensure_unique_material_code()`

Reglas:

- prefijo obligatorio `PT` / `MT`
- longitud máxima `<= 20`
- verificación de colisión en base de datos
- máximo 5 reintentos

### Integración en servicios de agregado

- `services/product_service.py`:
  - `create_product(...)` usa `ensure_unique_product_code()` solo si `code` viene vacío.
- `services/material_service.py`:
  - `create_material(...)` usa `ensure_unique_material_code()` solo si `code` viene vacío.

Esto evita contaminar DRF y mantiene la generación/orquestación en la capa de aplicación.

## Integración DRF usando servicios

Los serializers de `catalog` ya están conectados a los casos de uso. Esto deja listo el patrón DRF -> Service -> ORM.

- `FolderSerializer.create/update` delega en `create_folder` y `update_folder`
- `CollectionSerializer.create/update` delega en `create_collection` y `update_collection`
- `MaterialSerializer.create/update` delega en `create_material` y `update_material`
- `ProductSerializer.create/update` delega en `create_product` y `update_product`

Además:

- `created_by` se toma desde `request.user` si está autenticado
- `ProductSerializer` acepta `materials` como lista de IDs (write-only) para crear/editar la relación por `ProductMaterial`

### Ejemplo de creación de producto

Endpoint: `POST /api/products/`

Payload:

```json
{
  "name": "Producto Demo",
  "description": "Producto desde DRF + services",
  "product_type": "Camisas",
  "status": "DISEÑO",
  "stock": 10,
  "collection": 1,
  "materials": [1, 2, 3]
}
```

Resultado esperado:

- Se crea `Product`
- Se crean vínculos en `ProductMaterial`
- Se recalcula `production_cost`
- `created_by` se asigna automáticamente cuando aplica

## Admin (`admin.py`)

Se registran todos los modelos con configuración operativa:

- `list_display` informativo
- `search_fields` por nombres/códigos/usuario
- `list_filter` por estado/tipo/fechas
- inline para `ProductMaterial` dentro de `Product`

## Registro de app

En `config/settings.py` se registra explícitamente:

```python
'apps.catalog.apps.CatalogConfig'
```

Esto asegura que `ready()` ejecute el registro de señales en `apps.catalog.signals`.

## Migraciones

Se generó y aplicó:

- `apps/catalog/migrations/0001_initial.py`

Comandos usados:

```bash
docker-compose exec backend python manage.py makemigrations catalog
docker-compose exec backend python manage.py migrate
```

## Pruebas API

Se agregaron pruebas de integración DRF + services en:

- `apps/catalog/tests/test_api.py`

Cobertura incluida:

- Creación de `Product` con `materials` asignados por IDs
- Asignación automática de `created_by` para usuario autenticado
- Recalculo de `production_cost` al crear/editar materiales del producto
- Creación de `Material` sin autenticación con `created_by = null`

Ejecución:

```bash
docker-compose exec backend python manage.py test apps.catalog.tests.test_api -v 2
```

## Pruebas de código único

Archivo: `apps/catalog/tests/test_code_services.py`

Cobertura:

- Unit tests de generator (prefijo y longitud)
- Integration tests de colisión (mock de generator + consulta ORM real)
- Validación de regla "solo generar si code está vacío" en `create_product` y `create_material`

Ejecución:

```bash
docker-compose exec backend python manage.py test apps.catalog.tests -v 2
```
