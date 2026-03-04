import logging
from decimal import Decimal
from typing import Iterable, Iterator

from django.db.models import Sum
from django.db import transaction
from django.db.models.functions import Coalesce
from django.utils import timezone

from apps.catalog.domain.calculators.product_cost import calculate_cost
from apps.catalog.models import Product, ProductMaterial
from apps.catalog.services.task_tracking_service import track_task_queued


logger = logging.getLogger(__name__)
BATCH_SIZE = 500


def _chunked(values: Iterable[int], size: int) -> Iterator[list[int]]:
    """Descripción: Agrupa una secuencia de IDs en lotes de tamaño fijo para procesamiento incremental.

    Argumentos:
        values: Secuencia iterable de identificadores enteros.
        size: Tamaño máximo de cada lote.

    Retorna:
        Iterator[list[int]]: Iterador de listas de IDs por lote.
    """
    batch: list[int] = []
    for value in values:
        batch.append(value)
        if len(batch) >= size:
            yield batch
            batch = []
    if batch:
        yield batch


def _get_product_ids_for_material(material_id: int) -> Iterator[int]:
    """Descripción: Obtiene IDs de productos asociados a un material usando stream por iterator ORM.

    Argumentos:
        material_id: Identificador del material origen de recálculo.

    Retorna:
        Iterator[int]: Iterador de IDs de productos distintos asociados.
    """
    return (
        ProductMaterial.objects.filter(material_id=material_id)
        .values_list("product_id", flat=True)
        .distinct()
        .iterator(chunk_size=BATCH_SIZE)
    )


def _bulk_update_batch_costs(batch_ids: list[int]) -> int:
    """Descripción: Recalcula y persiste costos de producción para un lote de productos mediante bulk_update.

    Argumentos:
        batch_ids: Lista de IDs de productos a recalcular.

    Retorna:
        int: Cantidad de productos actualizados en el lote.
    """
    if not batch_ids:
        return 0

    products = list(
        Product.objects.filter(id__in=batch_ids)
        .annotate(calculated_sum=Coalesce(Sum("materials__unit_value"), Decimal("0.00")))
        .only("id", "production_cost", "updated_at")
    )

    now = timezone.now()
    for product in products:
        product.production_cost = calculate_cost([product.calculated_sum])
        product.updated_at = now

    Product.objects.bulk_update(products, ["production_cost", "updated_at"])
    return len(products)


def request_recalc_for_material(material_id: int) -> str:
    """Descripción: Solicita el recálculo asíncrono de costos para productos afectados por un material.

    Argumentos:
        material_id: Identificador del material cuyo unit_value cambió.

    Retorna:
        str: Identificador de tarea Celery encolada.
    """
    from apps.catalog.infrastructure.tasks import recalc_products_for_material_task

    task = recalc_products_for_material_task.delay(material_id)
    track_task_queued(task_id=task.id, task_type="recalc_products_for_material")
    logger.info("Recalculation task enqueued", extra={"material_id": material_id, "task_id": task.id})
    return task.id


def recalc_products_for_material(material_id: int) -> None:
    """Descripción: Recalcula production_cost de productos asociados a un material usando procesamiento por lotes.

    Argumentos:
        material_id: Identificador del material a propagar en recálculo.

    Retorna:
        None: No retorna valor; aplica actualizaciones persistentes en base de datos.
    """
    total_products = ProductMaterial.objects.filter(material_id=material_id).values("product_id").distinct().count()

    logger.info(
        "Recalculation start",
        extra={"material_id": material_id, "products_count": total_products, "batch_size": BATCH_SIZE},
    )

    processed = 0
    for index, batch_ids in enumerate(_chunked(_get_product_ids_for_material(material_id), BATCH_SIZE), start=1):
        with transaction.atomic():
            updated_count = _bulk_update_batch_costs(batch_ids)

        processed += updated_count

        logger.info(
            "Recalculation batch processed",
            extra={
                "material_id": material_id,
                "batch_index": index,
                "batch_count": len(batch_ids),
                "updated_count": updated_count,
                "processed_total": processed,
                "products_count": total_products,
            },
        )

    logger.info("Recalculation end", extra={"material_id": material_id, "products_count": total_products})
