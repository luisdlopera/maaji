from django.utils import timezone

from apps.catalog.models import TaskRun


def track_task_queued(*, task_id: str, task_type: str) -> TaskRun:
    """Descripción: Registra una tarea recién encolada en estado QUEUED.

    Argumentos:
        task_id: Identificador único de la tarea Celery.
        task_type: Tipo o nombre de tarea para observabilidad.

    Retorna:
        TaskRun: Registro persistido del encolamiento.
    """
    task_run, _ = TaskRun.objects.update_or_create(
        task_id=task_id,
        defaults={"task_type": task_type, "status": TaskRun.Status.QUEUED, "error_message": ""},
    )
    return task_run


def track_task_started(*, task_id: str) -> None:
    """Descripción: Marca una tarea en estado STARTED y registra timestamp de inicio.

    Argumentos:
        task_id: Identificador único de la tarea Celery.

    Retorna:
        None: No retorna valor; persiste estado de ejecución.
    """
    TaskRun.objects.filter(task_id=task_id).update(
        status=TaskRun.Status.STARTED,
        started_at=timezone.now(),
        error_message="",
    )


def track_task_finished(*, task_id: str, status: str, error_message: str = "") -> None:
    """Descripción: Marca una tarea como finalizada con estado terminal y timestamp de fin.

    Argumentos:
        task_id: Identificador único de la tarea Celery.
        status: Estado terminal (SUCCESS o FAILURE).
        error_message: Mensaje de error opcional en caso de fallo.

    Retorna:
        None: No retorna valor; persiste estado final de tarea.
    """
    TaskRun.objects.filter(task_id=task_id).update(
        status=status,
        finished_at=timezone.now(),
        error_message=error_message or "",
    )


def get_recent_task_runs(limit: int = 20):
    """Descripción: Obtiene ejecuciones recientes de tareas para monitoreo API.

    Argumentos:
        limit: Cantidad máxima de registros recientes a retornar.

    Retorna:
        QuerySet[TaskRun]: Consulta ordenada descendentemente por creación.
    """
    return TaskRun.objects.order_by("-created_at")[:limit]
