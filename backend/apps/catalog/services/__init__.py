from django.contrib.auth import get_user_model
from django.db import transaction

from apps.catalog.models import Collection, Folder

from .actor_service import resolve_created_by
from .code_service import ensure_unique_material_code, ensure_unique_product_code
from .cost_service import calculate_product_cost, update_product_cost
from .material_service import create_material, update_material
from .product_service import create_product, update_product
from .recalculation_service import recalc_products_for_material, request_recalc_for_material
from .task_tracking_service import get_recent_task_runs, track_task_finished, track_task_queued, track_task_started

User = get_user_model()


@transaction.atomic
def create_folder(*, name: str, actor=None, is_active: bool = True) -> Folder:
    """Descripción: Crea un Folder aplicando auditoría por actor autenticado.

    Argumentos:
        name: Nombre del folder a crear.
        actor: Usuario autenticado que ejecuta el caso de uso o None.
        is_active: Estado inicial de activación del folder.

    Retorna:
        Folder: Entidad persistida en base de datos.
    """
    return Folder.objects.create(name=name, is_active=is_active, created_by=resolve_created_by(actor))


@transaction.atomic
def update_folder(
    *,
    folder: Folder,
    name: str | None = None,
    is_active: bool | None = None,
) -> Folder:
    """Descripción: Actualiza los atributos permitidos de un Folder existente.

    Argumentos:
        folder: Instancia objetivo a modificar.
        name: Nuevo nombre opcional.
        is_active: Nuevo estado de activación opcional.

    Retorna:
        Folder: Entidad actualizada y persistida.
    """
    if name is not None:
        folder.name = name
    if is_active is not None:
        folder.is_active = is_active
    folder.save()
    return folder


@transaction.atomic
def create_collection(
    *,
    name: str,
    folder: Folder,
    status: str,
    actor=None,
) -> Collection:
    """Descripción: Crea una Collection vinculada a un Folder con trazabilidad de actor.

    Argumentos:
        name: Nombre de la colección.
        folder: Folder padre asociado.
        status: Estado inicial de la colección.
        actor: Usuario autenticado que ejecuta el caso de uso o None.

    Retorna:
        Collection: Entidad persistida en base de datos.
    """
    return Collection.objects.create(name=name, folder=folder, status=status, created_by=resolve_created_by(actor))


@transaction.atomic
def update_collection(
    *,
    collection: Collection,
    name: str | None = None,
    folder: Folder | None = None,
    status: str | None = None,
) -> Collection:
    """Descripción: Actualiza atributos permitidos de una Collection existente.

    Argumentos:
        collection: Instancia objetivo a modificar.
        name: Nuevo nombre opcional.
        folder: Nuevo folder padre opcional.
        status: Nuevo estado opcional.

    Retorna:
        Collection: Entidad actualizada y persistida.
    """
    if name is not None:
        collection.name = name
    if folder is not None:
        collection.folder = folder
    if status is not None:
        collection.status = status
    collection.save()
    return collection


__all__ = [
    "create_folder",
    "update_folder",
    "create_collection",
    "update_collection",
    "create_material",
    "update_material",
    "create_product",
    "update_product",
    "ensure_unique_product_code",
    "ensure_unique_material_code",
    "resolve_created_by",
    "calculate_product_cost",
    "update_product_cost",
    "request_recalc_for_material",
    "recalc_products_for_material",
    "track_task_queued",
    "track_task_started",
    "track_task_finished",
    "get_recent_task_runs",
]