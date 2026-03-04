# API Examples

Base URL: `http://localhost:8000/api`

## 0) Authentication (Token)

### Get Token
**POST** `/auth/token/`

Request:
```json
{
  "username": "admin",
  "password": "your-password"
}
```

Response 200:
```json
{
  "token": "<TOKEN_VALUE>"
}
```

### Use Token in Postman

- Header: `Authorization: Token <TOKEN_VALUE>`
- Example:
  - `Authorization: Token 2f8f7a...`

Con este header, los creates guardan `created_by` con el usuario autenticado.

## 1) Folders

### Create Folder
**POST** `/folders/`

Request:
```json
{
  "name": "Folder Primavera",
  "is_active": true
}
```

Response 201:
```json
{
  "id": 1,
  "name": "Folder Primavera",
  "is_active": true,
  "created_at": "2026-03-02T10:00:00Z",
  "created_by": 1
}
```

### List Folders (pagination + ordering)
**GET** `/folders/?page=1&page_size=10&ordering=-created_at`

Response 200:
```json
{
  "count": 1,
  "next": null,
  "previous": null,
  "results": [
    {
      "id": 1,
      "name": "Folder Primavera",
      "is_active": true,
      "created_at": "2026-03-02T10:00:00Z",
      "created_by": 1
    }
  ]
}
```

## 2) Collections

### Create Collection
**POST** `/collections/`

Request:
```json
{
  "name": "Collection SS26",
  "status": "ACTIVA",
  "folder": 1
}
```

Response 201:
```json
{
  "id": 1,
  "name": "Collection SS26",
  "status": "ACTIVA",
  "folder": 1,
  "folder_name": "Folder Primavera",
  "created_at": "2026-03-02T10:02:00Z",
  "created_by": 1
}
```

### Filter Collections by Folder
**GET** `/collections/?folder_id=1&ordering=name`

## 3) Materials

### Create Material
**POST** `/materials/`

Request:
```json
{
  "name": "Tela Premium",
  "description": "Algodón",
  "material_type": "Telas",
  "unit_measure": "m",
  "unit_value": "1200.00",
  "quantity": 30
}
```

Response 201:
```json
{
  "id": 1,
  "code": "MTABC1234567890XYZ1",
  "name": "Tela Premium",
  "description": "Algodón",
  "material_type": "Telas",
  "unit_measure": "m",
  "unit_value": "1200.00",
  "quantity": 30,
  "is_available": true,
  "created_at": "2026-03-02T10:04:00Z",
  "updated_at": "2026-03-02T10:04:00Z",
  "created_by": 1
}
```

### Filter Materials
**GET** `/materials/?type=Telas&is_available=true&ordering=-updated_at`

## 4) Products

### Create Product (ManyToMany with material IDs)
**POST** `/products/`

Request:
```json
{
  "name": "Camisa Pro",
  "description": "Nueva línea",
  "product_type": "Camisas",
  "status": "DISEÑO",
  "collection": 1,
  "stock": 20,
  "materials": [1, 2]
}
```

Response 201:
```json
{
  "id": 1,
  "code": "PTABC1234567890XYZ1",
  "name": "Camisa Pro",
  "description": "Nueva línea",
  "product_type": "Camisas",
  "status": "DISEÑO",
  "stock": 20,
  "production_cost": "1500.00",
  "collection": 1,
  "collection_name": "Collection SS26",
  "materials_embedded": [
    {
      "id": 1,
      "code": "MTABC1234567890XYZ1",
      "name": "Tela Premium",
      "unit_value": "1200.00",
      "is_available": true
    },
    {
      "id": 2,
      "code": "MTDEF1234567890XYZ2",
      "name": "Hilo Fino",
      "unit_value": "300.00",
      "is_available": true
    }
  ],
  "created_at": "2026-03-02T10:06:00Z",
  "updated_at": "2026-03-02T10:06:00Z",
  "created_by": 1
}
```

### Filter Products
**GET** `/products/?collection_id=1&status=DISEÑO&type=Camisas&ordering=-production_cost`

## 5) Update & Delete (all entities)

### Update Product
**PATCH** `/products/1/`

Request:
```json
{
  "status": "ACTIVOS",
  "materials": [2]
}
```

### Delete Material
**DELETE** `/materials/1/`

Response: `204 No Content`

## 6) Error examples

### Invalid `folder_id`
**GET** `/collections/?folder_id=abc`

Response 400:
```json
{
  "folder_id": ["Debe ser un entero positivo."]
}
```

### Invalid `is_available`
**GET** `/materials/?is_available=maybe`

Response 400:
```json
{
  "is_available": ["Valor inválido 'maybe'. Usa true/false."]
}
```

## 7) Monitoring endpoints

### Health (DB + Redis)
**GET** `/health`

Response 200:
```json
{
  "status": "ok",
  "db": { "ok": true },
  "redis": { "ok": true }
}
```

### Celery Health (broker + inspect)
**GET** `/celery/health`

Response 200:
```json
{
  "status": "ok",
  "broker_reachable": true,
  "inspect_ping": {
    "worker@hostname": { "ok": "pong" }
  }
}
```

### Recent Tasks (TaskRun)
**GET** `/tasks/recent?limit=10`

Response 200:
```json
{
  "count": 2,
  "results": [
    {
      "id": 10,
      "task_id": "f7a8...",
      "task_type": "recalc_products_for_material",
      "status": "SUCCESS",
      "started_at": "2026-03-03T14:10:01Z",
      "finished_at": "2026-03-03T14:10:02Z",
      "error_message": "",
      "created_at": "2026-03-03T14:10:01Z",
      "updated_at": "2026-03-03T14:10:02Z"
    }
  ]
}
```

## 8) Async recalculation verification

### Update Material and capture task_id
**PATCH** `/materials/1/`

Request:
```json
{
  "unit_value": "1450.00"
}
```

Response headers:
- `X-Recalc-Task-Id: <celery-task-id>`

Verifica luego:
- Flower (`http://localhost:5555`) usando ese `task_id`.
- `GET /tasks/recent` para ver transición `QUEUED -> STARTED -> SUCCESS/FAILURE`.

## Postman quick setup

- Collection variable `baseUrl` = `http://localhost:8000/api`
- Example endpoint: `{{baseUrl}}/products/`
- Auth sesión (admin/browsable API): cookie de sesión Django.
- Auth token: `Authorization: Token {{token}}`.
