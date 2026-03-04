from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.catalog.interfaces.views import (
    CeleryHealthAPIView,
    CollectionViewSet,
    FolderViewSet,
    HealthCheckAPIView,
    MaterialViewSet,
    ProductViewSet,
    RecentTasksAPIView,
)

router = DefaultRouter()
router.register(r"folders", FolderViewSet)
router.register(r"collections", CollectionViewSet)
router.register(r"products", ProductViewSet)
router.register(r"materials", MaterialViewSet)

urlpatterns = [
    path("", include(router.urls)),
    path("health", HealthCheckAPIView.as_view(), name="health-check"),
    path("celery/health", CeleryHealthAPIView.as_view(), name="celery-health"),
    path("tasks/recent", RecentTasksAPIView.as_view(), name="recent-tasks"),
]
