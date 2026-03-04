from django.apps import AppConfig

class CatalogConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.catalog'

    def ready(self):
        import apps.catalog.infrastructure.celery_signals  # noqa: F401
        import apps.catalog.infrastructure.tasks  # noqa: F401
        import apps.catalog.signals  # noqa: F401
