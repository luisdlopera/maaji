from decimal import Decimal
import logging
from typing import Any

from django.contrib.auth import get_user_model
from django.db import transaction

from apps.catalog.domain.policies.initial_values import initial_material_quantity, initial_material_value
from apps.catalog.models import Material

from .actor_service import resolve_created_by
from .code_service import ensure_unique_material_code
from .recalculation_service import request_recalc_for_material

User = get_user_model()
logger = logging.getLogger(__name__)


@transaction.atomic
def create_material(
    *,
    name: str,
    description: str = "",
    unit_value: Decimal | None = None,
    quantity: int | None = None,
    material_type: str,
    unit_measure: str,
    actor: Any | None = None,
    code: str | None = None,
) -> Material:
    """Descripción: Crea un Material aplicando defaults de dominio, código único y auditoría por actor.

    Argumentos:
        name: Nombre del material.
        description: Descripción opcional.
        unit_value: Valor unitario opcional (si falta se aplica política inicial).
        quantity: Cantidad opcional (si falta se aplica política inicial).
        material_type: Tipo de material.
        unit_measure: Unidad de medida.
        actor: Usuario autenticado que ejecuta el caso de uso o None.
        code: Código opcional; si no llega se genera uno único.

    Retorna:
        Material: Entidad persistida en base de datos.
    """
    if not code:
        code = ensure_unique_material_code()
    if unit_value is None:
        unit_value = initial_material_value()
    if quantity is None:
        quantity = initial_material_quantity()

    return Material.objects.create(
        code=code,
        name=name,
        description=description,
        unit_value=unit_value,
        quantity=quantity,
        material_type=material_type,
        unit_measure=unit_measure,
        created_by=resolve_created_by(actor),
    )


@transaction.atomic
def update_material(
    *,
    material: Material,
    name: str | None = None,
    description: str | None = None,
    unit_value: Decimal | None = None,
    quantity: int | None = None,
    material_type: str | None = None,
    unit_measure: str | None = None,
) -> Material:
    """Descripción: Actualiza un Material y encola recálculo asíncrono si cambia unit_value.

    Argumentos:
        material: Instancia objetivo a modificar.
        name: Nuevo nombre opcional.
        description: Nueva descripción opcional.
        unit_value: Nuevo valor unitario opcional.
        quantity: Nueva cantidad opcional.
        material_type: Nuevo tipo opcional.
        unit_measure: Nueva unidad opcional.

    Retorna:
        Material: Entidad actualizada; puede incluir atributo efímero _recalc_task_id.
    """
    old_unit_value = material.unit_value

    if name is not None:
        material.name = name
    if description is not None:
        material.description = description
    if unit_value is not None:
        material.unit_value = unit_value
    if quantity is not None:
        material.quantity = quantity
    if material_type is not None:
        material.material_type = material_type
    if unit_measure is not None:
        material.unit_measure = unit_measure
    material.save()

    if unit_value is not None and unit_value != old_unit_value:
        logger.info(
            "Material unit_value changed; enqueue recalculation",
            extra={"material_id": material.id, "old_unit_value": str(old_unit_value), "new_unit_value": str(unit_value)},
        )
        task_id = request_recalc_for_material(material.id)
        setattr(material, "_recalc_task_id", task_id)
    elif unit_value is not None:
        logger.info(
            "Material unit_value unchanged; recalculation skipped",
            extra={"material_id": material.id, "unit_value": str(unit_value)},
        )

    return material
