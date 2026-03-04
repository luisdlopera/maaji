from celery.signals import task_failure, task_postrun, task_prerun

from apps.catalog.models import TaskRun
from apps.catalog.services.task_tracking_service import track_task_finished, track_task_started


@task_prerun.connect
def on_task_prerun(task_id=None, task=None, **kwargs):
    if task_id:
        track_task_started(task_id=task_id)


@task_postrun.connect
def on_task_postrun(task_id=None, state=None, **kwargs):
    if not task_id:
        return

    if state == "SUCCESS":
        track_task_finished(task_id=task_id, status=TaskRun.Status.SUCCESS)


@task_failure.connect
def on_task_failure(task_id=None, exception=None, **kwargs):
    if not task_id:
        return

    track_task_finished(
        task_id=task_id,
        status=TaskRun.Status.FAILURE,
        error_message=str(exception) if exception else "",
    )
