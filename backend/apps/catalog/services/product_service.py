from apps.catalog.models import Collection, Product, ProductMaterial
from django.contrib.auth import get_user_model
from django.db import transaction
from typing import Any

from apps.catalog.domain.policies.initial_values import initial_stock

from .actor_service import resolve_created_by
from .code_service import ensure_unique_product_code
from .cost_service import update_product_cost

User = get_user_model()


@transaction.atomic
def create_product(
    *,
    name: str,
    collection: Collection,
    product_type: str,
    status: str,
    stock: int | None = None,
    description: str = "",
    material_ids: list[int] | None = None,
    actor: Any | None = None,
    code: str | None = None,
) -> Product:
    """Descripción: Crea un Product con código único, defaults de dominio, auditoría y materiales opcionales.

    Argumentos:
        name: Nombre del producto.
        collection: Colección asociada.
        product_type: Tipo de producto.
        status: Estado inicial del producto.
        stock: Stock opcional (si falta se aplica política inicial).
        description: Descripción opcional.
        material_ids: Lista opcional de IDs de materiales a vincular.
        actor: Usuario autenticado que ejecuta el caso de uso o None.
        code: Código opcional; si no llega se genera uno único.

    Retorna:
        Product: Entidad persistida en base de datos.
    """
    if not code:
        code = ensure_unique_product_code()
    if stock is None:
        stock = initial_stock()

    product = Product.objects.create(
        code=code,
        name=name,
        description=description,
        collection=collection,
        product_type=product_type,
        status=status,
        stock=stock,
        created_by=resolve_created_by(actor),
    )

    if material_ids:
        ProductMaterial.objects.bulk_create(
            [ProductMaterial(product=product, material_id=material_id) for material_id in material_ids],
            ignore_conflicts=True,
        )
        update_product_cost(product.id)

    return product


@transaction.atomic
def update_product(
    *,
    product: Product,
    name: str | None = None,
    description: str | None = None,
    collection: Collection | None = None,
    product_type: str | None = None,
    status: str | None = None,
    stock: int | None = None,
    material_ids: list[int] | None = None,
) -> Product:
    """Descripción: Actualiza atributos y relación de materiales de un Product, recalculando costo persistente.

    Argumentos:
        product: Instancia objetivo a modificar.
        name: Nuevo nombre opcional.
        description: Nueva descripción opcional.
        collection: Nueva colección opcional.
        product_type: Nuevo tipo opcional.
        status: Nuevo estado opcional.
        stock: Nuevo stock opcional.
        material_ids: Lista opcional de IDs para sincronizar relación M2M.

    Retorna:
        Product: Entidad actualizada y persistida.
    """
    if name is not None:
        product.name = name
    if description is not None:
        product.description = description
    if collection is not None:
        product.collection = collection
    if product_type is not None:
        product.product_type = product_type
    if status is not None:
        product.status = status
    if stock is not None:
        product.stock = stock
    product.save()

    if material_ids is not None:
        ProductMaterial.objects.filter(product=product).exclude(material_id__in=material_ids).delete()
        existing_ids = set(
            ProductMaterial.objects.filter(product=product, material_id__in=material_ids).values_list(
                "material_id", flat=True
            )
        )
        ProductMaterial.objects.bulk_create(
            [
                ProductMaterial(product=product, material_id=material_id)
                for material_id in material_ids
                if material_id not in existing_ids
            ],
            ignore_conflicts=True,
        )
        update_product_cost(product.id)

    return product
