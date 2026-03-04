# Maaji Material & Product Manager

Prueba Técnica para Maaji enfocada en gestión de jerarquías y recálculo masivo asíncrono.

## Requisitos
- Docker y Docker Compose instalados.

## Cómo levantar el proyecto
Solo necesitas ejecutar el siguiente comando en la raíz:
```bash
docker-compose up --build
```

## Servicios
- **Frontend (3000)**: [http://localhost:3000](http://localhost:3000) (Next.js + HeroUI)
- **Backend API (8000)**: [http://localhost:8000/api](http://localhost:8000/api) (Django DRF)
- **Admin (8000/admin)**: [http://localhost:8000/admin](http://localhost:8000/admin)
- **Flower (5555)**: [http://localhost:5555](http://localhost:5555)

## Comandos Útiles
- **Crear Superusuario**:
  ```bash
  docker-compose exec backend python manage.py createsuperuser
  ```
- **Aplicar migraciones (incluye authtoken)**:
  ```bash
  docker-compose exec backend python manage.py migrate
  ```
- **Ver Logs de Celery**:
  ```bash
  docker-compose logs -f worker
  ```

## Decisiones Técnicas
- **Decimal para costos**: Se usa el tipo `DecimalField` para garantizar precisión financiera.
- **Task Idempotency**: Las tareas de recálculo están diseñadas para ejecutarse sin efectos secundarios si se repiten.
- **Atomicidad**: La creación de códigos únicos se maneja de forma segura.

## Documentación de Catalog (DDD-lite)
- Ver documentación técnica en `backend/apps/catalog/README.md`.
- Arquitectura DDD-lite: `docs/ARCHITECTURE.md`.
- Ejemplos de API/Postman: `docs/API_EXAMPLES.md`.

## Recalculo asíncrono de production_cost (Celery + Redis)

Cuando cambia `Material.unit_value`, el backend encola una tarea asíncrona para recalcular el `production_cost` de todos los productos asociados, sin bloquear la request HTTP.

### Flujo

- `material_service.update_material(...)` compara valor anterior vs nuevo.
- Si cambió, llama `request_recalc_for_material(material_id)`.
- Se encola task Celery y se retorna `task_id` (header opcional `X-Recalc-Task-Id` en respuesta HTTP).
- Worker ejecuta recálculo en batches (500) y persiste costos.

### Probar localmente

1. Levantar servicios:
  ```bash
  docker-compose up --build
  ```
2. Crear/actualizar un material vía API (`PATCH /api/materials/{id}/`) cambiando `unit_value`.
3. Revisar respuesta HTTP: header `X-Recalc-Task-Id`.
4. Ver logs del worker:
  ```bash
  docker-compose logs -f worker
  ```

### Ver la tarea en Flower

- Abrir `http://localhost:5555`.
- Buscar task `recalc_products_for_material`.
- Ver estado (`RECEIVED`, `STARTED`, `SUCCESS`/`FAILURE`) y tiempos de ejecución.

## Monitoreo (Health + Celery + Tracking)

### Endpoints

- `GET /api/health`
  - valida DB (`SELECT 1`) y Redis (`PING`).
- `GET /api/celery/health`
  - valida broker reachable.
  - intenta `inspect ping` a workers (si disponible).
- `GET /api/tasks/recent?limit=20`
  - lista ejecuciones recientes de tareas desde DB (`TaskRun`).

### Checklist de verificación

1. Levantar stack:
   ```bash
   docker-compose up --build
   ```
2. Validar salud:
   ```bash
   curl http://localhost:8000/api/health
   curl http://localhost:8000/api/celery/health
   ```
3. Disparar recálculo cambiando `Material.unit_value`.
4. Confirmar header `X-Recalc-Task-Id` en respuesta de `PATCH /api/materials/{id}/`.
5. Ver tarea en Flower: `http://localhost:5555`.
6. Ver persistencia de estado en tiempo real:
   ```bash
   curl "http://localhost:8000/api/tasks/recent?limit=10"
   ```

## Cómo probar con Postman

1. Importar requests desde `docs/API_EXAMPLES.md`.
2. Definir variable `baseUrl = http://localhost:8000/api`.
3. Obtener token en `POST {{baseUrl}}/auth/token/`.
4. Configurar header: `Authorization: Token {{token}}`.
5. Probar CRUD (`folders`, `collections`, `materials`, `products`).
6. Probar monitoreo (`health`, `celery/health`, `tasks/recent`).

### Evidencia de tiempo real esperada

- Flower muestra transición de estados de la tarea.
- `/api/tasks/recent` refleja `QUEUED` -> `STARTED` -> `SUCCESS`/`FAILURE` con timestamps.

## created_by como preocupación transversal (DDD-lite)

### Flujo actor -> Service Layer -> created_by

- En `interfaces/serializers`, `created_by` está en `read_only_fields`.
- En `interfaces/views`, los endpoints de creación llaman servicios con `actor=request.user`.
- En `services`, se resuelve `created_by` con `resolve_created_by(actor)`:
  - si el actor está autenticado, se persiste en `created_by`;
  - si no está autenticado (o es `None`), se guarda `created_by = null`.

Este enfoque mantiene la auditoría en la capa de aplicación (services) y evita lógica de negocio en serializers/views.

### Cómo validar que created_by se guarda

1. Levanta el stack:
  ```bash
  docker-compose up --build
  ```
2. Crea superusuario:
  ```bash
  docker-compose exec backend python manage.py createsuperuser
  ```
3. Inicia sesión en `http://localhost:8000/admin`.
4. Crea una entidad desde admin o desde la Browsable API (`/api/folders/`, `/api/products/`, etc.).
5. Verifica en admin que el campo `created_by` tenga el usuario autenticado.
6. Repite sin autenticación y confirma que `created_by` quede `null`.

### Auth mínima habilitada

- `SessionAuthentication` activa (admin/browsable API).
- `TokenAuthentication` preparada.
- JWT dejado como opción comentada en `config/settings.py` para activación futura.

## Checklist final de evaluación

- [ ] `docker-compose up --build` levanta frontend, backend, worker, redis, db y flower.
- [ ] `GET /api/health` responde DB/Redis OK.
- [ ] `GET /api/celery/health` responde broker reachable (+ inspect ping si hay worker).
- [ ] `POST /api/auth/token/` genera token válido.
- [ ] CRUD completo en `/api/folders`, `/api/collections`, `/api/materials`, `/api/products`.
- [ ] Filtros, paginación y ordering funcionan según especificación.
- [ ] `created_by` se persiste cuando hay actor autenticado.
- [ ] Cambio de `Material.unit_value` retorna `X-Recalc-Task-Id`.
- [ ] Flower muestra la tarea `recalc_products_for_material` en tiempo real.
- [ ] `GET /api/tasks/recent` muestra transición de estados de tareas.
- [ ] Suite de pruebas de catálogo pasa en verde.

## Troubleshooting

- **`docker-compose up --build` termina con código 130**
  - Reinicia servicios: `docker-compose down -v && docker-compose up --build`.
- **Backend no conecta a DB (auth failed)**
  - Limpia volumen Postgres local: `docker-compose down -v` y vuelve a levantar.
- **No aparecen tareas en Flower**
  - Verifica worker activo: `docker-compose ps`.
  - Revisa logs: `docker-compose logs -f worker`.
  - Confirma broker: `GET /api/celery/health`.
- **No se actualiza `production_cost` tras cambiar `unit_value`**
  - Verifica que PATCH realmente cambie el valor.
  - Revisa header `X-Recalc-Task-Id` en respuesta.
  - Consulta `GET /api/tasks/recent` para estado de ejecución.
- **Errores de migración**
  - Ejecuta: `docker-compose exec backend python manage.py migrate`.
