from decimal import Decimal
from django.contrib.auth import get_user_model
from django.core.validators import MinValueValidator
from django.db import models

from .domain.constants import (
    COLLECTION_NAME_MAX_LENGTH,
    DESCRIPTION_MAX_LENGTH,
    MATERIAL_CODE_MAX_LENGTH,
    MATERIAL_NAME_MAX_LENGTH,
    PRODUCT_CODE_MAX_LENGTH,
    PRODUCT_NAME_MAX_LENGTH,
    STATUS_MAX_LENGTH,
    TYPE_MAX_LENGTH,
    UNIT_MAX_LENGTH,
)
from .domain.enums import (
    CollectionStatus,
    MaterialType,
    ProductStatus,
    ProductType,
    UnitMeasure,
)


User = get_user_model()

class Folder(models.Model):
    name = models.CharField(max_length=COLLECTION_NAME_MAX_LENGTH)
    created_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self):
        return self.name

class Collection(models.Model):
    name = models.CharField(max_length=COLLECTION_NAME_MAX_LENGTH)
    created_at = models.DateTimeField(auto_now_add=True)
    status = models.CharField(
        max_length=STATUS_MAX_LENGTH,
        choices=CollectionStatus.choices,
        default=CollectionStatus.ACTIVE,
    )
    folder = models.ForeignKey(Folder, on_delete=models.CASCADE, related_name="collections")
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self):
        return f"{self.folder.name} > {self.name}"

class Material(models.Model):
    code = models.CharField(max_length=MATERIAL_CODE_MAX_LENGTH, unique=True, editable=False)
    name = models.CharField(max_length=MATERIAL_NAME_MAX_LENGTH)
    description = models.CharField(max_length=DESCRIPTION_MAX_LENGTH, blank=True)
    unit_value = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    quantity = models.IntegerField(validators=[MinValueValidator(0)])
    is_available = models.BooleanField(default=False, editable=False)
    material_type = models.CharField(max_length=TYPE_MAX_LENGTH, choices=MaterialType.choices)
    unit_measure = models.CharField(max_length=UNIT_MAX_LENGTH, choices=UnitMeasure.choices)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        ordering = ("-created_at",)

    def save(self, *args, **kwargs):
        self.is_available = self.quantity > 0
        update_fields = kwargs.get("update_fields")
        if update_fields is not None:
            normalized_fields = set(update_fields)
            normalized_fields.add("is_available")
            kwargs["update_fields"] = tuple(normalized_fields)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"[{self.code}] {self.name}"

class Product(models.Model):
    code = models.CharField(max_length=PRODUCT_CODE_MAX_LENGTH, unique=True, editable=False)
    name = models.CharField(max_length=PRODUCT_NAME_MAX_LENGTH)
    description = models.CharField(max_length=DESCRIPTION_MAX_LENGTH, blank=True)
    production_cost = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"), editable=False)
    status = models.CharField(
        max_length=STATUS_MAX_LENGTH,
        choices=ProductStatus.choices,
        default=ProductStatus.DESIGN,
    )
    product_type = models.CharField(max_length=TYPE_MAX_LENGTH, choices=ProductType.choices)
    stock = models.IntegerField(validators=[MinValueValidator(0)])
    collection = models.ForeignKey(Collection, on_delete=models.CASCADE, related_name="products")
    materials = models.ManyToManyField(Material, through="ProductMaterial", related_name="products")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        ordering = ("-created_at",)

    def recalculate_cost(self):
        """
        Calcula la suma de los valores unitarios de los materiales asociados.
        """
        total = self.materials.aggregate(total=models.Sum("unit_value"))["total"] or Decimal("0.00")
        self.production_cost = total
        self.save(update_fields=["production_cost", "updated_at"])

    def __str__(self):
        return f"[{self.code}] {self.name}"

class ProductMaterial(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    material = models.ForeignKey(Material, on_delete=models.CASCADE)

    class Meta:
        unique_together = ("product", "material")

    def __str__(self):
        return f"{self.product.code} - {self.material.code}"


class TaskRun(models.Model):
    class Status(models.TextChoices):
        QUEUED = "QUEUED", "Queued"
        STARTED = "STARTED", "Started"
        SUCCESS = "SUCCESS", "Success"
        FAILURE = "FAILURE", "Failure"

    task_id = models.CharField(max_length=120, unique=True)
    task_type = models.CharField(max_length=120)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.QUEUED)
    started_at = models.DateTimeField(null=True, blank=True)
    finished_at = models.DateTimeField(null=True, blank=True)
    error_message = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self):
        return f"{self.task_type} ({self.status})"
