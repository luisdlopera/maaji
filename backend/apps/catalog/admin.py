from django.contrib import admin
from .models import Collection, Folder, Material, Product, ProductMaterial, TaskRun

@admin.register(Folder)
class FolderAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "is_active", "created_by", "created_at")
    search_fields = ("name", "created_by__username", "created_by__email")
    list_filter = ("is_active", "created_at")
    ordering = ("-created_at",)

@admin.register(Collection)
class CollectionAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "folder", "status", "created_by", "created_at")
    search_fields = ("name", "folder__name", "created_by__username", "created_by__email")
    list_filter = ("status", "folder", "created_at")
    ordering = ("-created_at",)

@admin.register(Material)
class MaterialAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "code",
        "name",
        "material_type",
        "unit_measure",
        "unit_value",
        "quantity",
        "is_available",
        "created_at",
        "updated_at",
    )
    list_filter = ("material_type", "unit_measure", "is_available", "created_at", "updated_at")
    search_fields = ("code", "name", "description", "created_by__username", "created_by__email")
    readonly_fields = ("code", "is_available", "created_at", "updated_at")
    ordering = ("-created_at",)

class ProductMaterialInline(admin.TabularInline):
    model = ProductMaterial
    extra = 1
    autocomplete_fields = ("material",)

@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "code",
        "name",
        "product_type",
        "status",
        "stock",
        "production_cost",
        "collection",
        "created_at",
        "updated_at",
    )
    list_filter = ("status", "product_type", "collection", "created_at", "updated_at")
    search_fields = (
        "code",
        "name",
        "description",
        "collection__name",
        "created_by__username",
        "created_by__email",
    )
    readonly_fields = ("code", "production_cost", "created_at", "updated_at")
    autocomplete_fields = ("collection",)
    ordering = ("-created_at",)
    inlines = [ProductMaterialInline]


@admin.register(ProductMaterial)
class ProductMaterialAdmin(admin.ModelAdmin):
    list_display = ("id", "product", "material")
    list_filter = ("product__collection", "material__material_type", "material__unit_measure")
    search_fields = ("product__code", "product__name", "material__code", "material__name")


@admin.register(TaskRun)
class TaskRunAdmin(admin.ModelAdmin):
    list_display = ("id", "task_id", "task_type", "status", "started_at", "finished_at", "created_at")
    list_filter = ("status", "task_type", "created_at")
    search_fields = ("task_id", "task_type", "error_message")
    readonly_fields = (
        "task_id",
        "task_type",
        "status",
        "started_at",
        "finished_at",
        "error_message",
        "created_at",
        "updated_at",
    )
