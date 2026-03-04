from rest_framework import serializers

from apps.catalog.models import Collection, Folder, Material, Product, TaskRun


class FolderSerializer(serializers.ModelSerializer):
    class Meta:
        model = Folder
        fields = "__all__"
        read_only_fields = ("id", "created_at", "created_by")


class CollectionSerializer(serializers.ModelSerializer):
    folder_name = serializers.ReadOnlyField(source="folder.name")

    class Meta:
        model = Collection
        fields = "__all__"
        read_only_fields = ("id", "created_at", "created_by")


class MaterialSerializer(serializers.ModelSerializer):
    class Meta:
        model = Material
        fields = "__all__"
        read_only_fields = ("id", "code", "is_available", "created_at", "updated_at", "created_by")
        extra_kwargs = {
            "unit_value": {"required": False},
            "quantity": {"required": False},
        }


class EmbeddedMaterialSerializer(serializers.ModelSerializer):
    class Meta:
        model = Material
        fields = ("id", "code", "name", "unit_value", "is_available")


class ProductSerializer(serializers.ModelSerializer):
    collection_name = serializers.ReadOnlyField(source="collection.name")
    materials = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=Material.objects.all(),
        write_only=True,
        required=False,
    )
    materials_embedded = EmbeddedMaterialSerializer(source="materials", many=True, read_only=True)

    class Meta:
        model = Product
        fields = "__all__"
        read_only_fields = ("id", "code", "production_cost", "created_at", "updated_at", "created_by")
        extra_kwargs = {
            "stock": {"required": False},
        }


class TaskRunSerializer(serializers.ModelSerializer):
    class Meta:
        model = TaskRun
        fields = (
            "id",
            "task_id",
            "task_type",
            "status",
            "started_at",
            "finished_at",
            "error_message",
            "created_at",
            "updated_at",
        )
