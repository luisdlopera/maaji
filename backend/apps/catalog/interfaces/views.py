from rest_framework import filters, status, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.views import APIView
from rest_framework.response import Response
from django.conf import settings
from django.db import connection
from redis import Redis

from config.celery import app as celery_app

from apps.catalog.interfaces.serializers import (
    CollectionSerializer,
    FolderSerializer,
    MaterialSerializer,
    ProductSerializer,
    TaskRunSerializer,
)
from apps.catalog.models import Collection, Folder, Material, Product
from apps.catalog.services import (
    create_collection,
    create_folder,
    create_material,
    create_product,
    update_collection,
    update_folder,
    update_material,
    update_product,
)
from apps.catalog.services.task_tracking_service import get_recent_task_runs


def _get_request_actor(request):
    return getattr(request, "user", None)


def _parse_bool(value: str, field_name: str) -> bool:
    normalized = value.strip().lower()
    if normalized in {"true", "1", "yes"}:
        return True
    if normalized in {"false", "0", "no"}:
        return False
    raise ValidationError({field_name: [f"Valor inválido '{value}'. Usa true/false."]})


class StandardPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 100


class FolderViewSet(viewsets.ModelViewSet):
    queryset = Folder.objects.select_related("created_by").all()
    serializer_class = FolderSerializer
    pagination_class = StandardPagination
    filter_backends = [filters.OrderingFilter, filters.SearchFilter]
    ordering_fields = ["id", "name", "created_at"]
    ordering = ["-created_at"]
    search_fields = ["name"]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        instance = create_folder(actor=_get_request_actor(request), **serializer.validated_data)
        output = self.get_serializer(instance)
        headers = self.get_success_headers(output.data)
        return Response(output.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        updated = update_folder(folder=instance, **serializer.validated_data)
        return Response(self.get_serializer(updated).data)


class CollectionViewSet(viewsets.ModelViewSet):
    queryset = Collection.objects.select_related("folder", "created_by").all()
    serializer_class = CollectionSerializer
    pagination_class = StandardPagination
    filter_backends = [filters.OrderingFilter, filters.SearchFilter]
    ordering_fields = ["id", "name", "created_at", "status"]
    ordering = ["-created_at"]
    search_fields = ["name", "folder__name"]

    def get_queryset(self):
        queryset = super().get_queryset()
        folder_id = self.request.query_params.get("folder_id")
        if folder_id is not None:
            if not folder_id.isdigit():
                raise ValidationError({"folder_id": ["Debe ser un entero positivo."]})
            queryset = queryset.filter(folder_id=int(folder_id))
        return queryset

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        instance = create_collection(actor=_get_request_actor(request), **serializer.validated_data)
        output = self.get_serializer(instance)
        headers = self.get_success_headers(output.data)
        return Response(output.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        updated = update_collection(collection=instance, **serializer.validated_data)
        return Response(self.get_serializer(updated).data)


class MaterialViewSet(viewsets.ModelViewSet):
    queryset = Material.objects.select_related("created_by").all()
    serializer_class = MaterialSerializer
    pagination_class = StandardPagination
    filter_backends = [filters.OrderingFilter, filters.SearchFilter]
    ordering_fields = ["id", "name", "unit_value", "quantity", "created_at", "updated_at"]
    ordering = ["-created_at"]
    search_fields = ["code", "name"]

    def get_queryset(self):
        queryset = super().get_queryset()

        type_value = self.request.query_params.get("type")
        if type_value is not None:
            queryset = queryset.filter(material_type=type_value)

        is_available = self.request.query_params.get("is_available")
        if is_available is not None:
            queryset = queryset.filter(is_available=_parse_bool(is_available, "is_available"))

        return queryset

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        instance = create_material(actor=_get_request_actor(request), **serializer.validated_data)
        output = self.get_serializer(instance)
        headers = self.get_success_headers(output.data)
        return Response(output.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        updated = update_material(material=instance, **serializer.validated_data)
        headers = {}
        recalc_task_id = getattr(updated, "_recalc_task_id", None)
        if recalc_task_id:
            headers["X-Recalc-Task-Id"] = recalc_task_id
        return Response(self.get_serializer(updated).data, headers=headers)


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.select_related("collection", "created_by").prefetch_related("materials").all()
    serializer_class = ProductSerializer
    pagination_class = StandardPagination
    filter_backends = [filters.OrderingFilter, filters.SearchFilter]
    ordering_fields = ["id", "name", "stock", "production_cost", "created_at", "updated_at", "status", "product_type"]
    ordering = ["-created_at"]
    search_fields = ["code", "name", "collection__name"]

    def get_queryset(self):
        queryset = super().get_queryset()

        collection_id = self.request.query_params.get("collection_id")
        if collection_id is not None:
            if not collection_id.isdigit():
                raise ValidationError({"collection_id": ["Debe ser un entero positivo."]})
            queryset = queryset.filter(collection_id=int(collection_id))

        status_value = self.request.query_params.get("status")
        if status_value is not None:
            queryset = queryset.filter(status=status_value)

        type_value = self.request.query_params.get("type")
        if type_value is not None:
            queryset = queryset.filter(product_type=type_value)

        return queryset

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        validated_data = dict(serializer.validated_data)
        material_ids = [material.id for material in validated_data.pop("materials", [])]
        instance = create_product(
            actor=_get_request_actor(request),
            material_ids=material_ids,
            **validated_data,
        )
        output = self.get_serializer(instance)
        headers = self.get_success_headers(output.data)
        return Response(output.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)

        validated_data = dict(serializer.validated_data)
        material_ids = None
        if "materials" in validated_data:
            material_ids = [material.id for material in validated_data.pop("materials")]

        updated = update_product(product=instance, material_ids=material_ids, **validated_data)
        return Response(self.get_serializer(updated).data)


class HealthCheckAPIView(APIView):
    def get(self, request):
        db_ok = False
        redis_ok = False

        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
                cursor.fetchone()
            db_ok = True
        except Exception:
            db_ok = False

        try:
            Redis.from_url(settings.CELERY_BROKER_URL).ping()
            redis_ok = True
        except Exception:
            redis_ok = False

        payload = {
            "status": "ok" if db_ok and redis_ok else "degraded",
            "db": {"ok": db_ok},
            "redis": {"ok": redis_ok},
        }
        http_status = status.HTTP_200_OK if db_ok and redis_ok else status.HTTP_503_SERVICE_UNAVAILABLE
        return Response(payload, status=http_status)


class CeleryHealthAPIView(APIView):
    def get(self, request):
        broker_ok = False
        inspect_ping = None

        try:
            connection_obj = celery_app.connection_for_write()
            connection_obj.ensure_connection(max_retries=1)
            broker_ok = True
        except Exception:
            broker_ok = False

        if broker_ok:
            try:
                inspect_ping = celery_app.control.inspect(timeout=1.0).ping()
            except Exception:
                inspect_ping = None

        payload = {
            "status": "ok" if broker_ok else "degraded",
            "broker_reachable": broker_ok,
            "inspect_ping": inspect_ping,
        }
        http_status = status.HTTP_200_OK if broker_ok else status.HTTP_503_SERVICE_UNAVAILABLE
        return Response(payload, status=http_status)


class RecentTasksAPIView(APIView):
    def get(self, request):
        limit_raw = request.query_params.get("limit", "20")
        if not str(limit_raw).isdigit():
            raise ValidationError({"limit": ["Debe ser un entero positivo."]})

        limit = min(int(limit_raw), 100)
        serializer = TaskRunSerializer(get_recent_task_runs(limit=limit), many=True)
        return Response({"count": len(serializer.data), "results": serializer.data})
