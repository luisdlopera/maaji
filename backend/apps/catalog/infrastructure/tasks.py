import logging

from celery import shared_task

from apps.catalog.services.recalculation_service import recalc_products_for_material


logger = logging.getLogger(__name__)


@shared_task(name="recalc_products_for_material")
def recalc_products_for_material_task(material_id: int) -> None:
    """Descripción: Ejecuta en worker Celery el recálculo batch de costos para productos afectados por un material.

    Argumentos:
        material_id: Identificador del material que disparó el recálculo.

    Retorna:
        None: No retorna valor; delega persistencia al service layer.
    """
    logger.info("Celery task start", extra={"material_id": material_id})
    recalc_products_for_material(material_id)
    logger.info("Celery task end", extra={"material_id": material_id})
