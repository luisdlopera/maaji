from django.db import models


class CollectionStatus(models.TextChoices):
    ACTIVE = "ACTIVA", "Activa"
    INACTIVE = "INACTIVA", "Inactiva"


class ProductStatus(models.TextChoices):
    ACTIVE = "ACTIVOS", "Activos"
    INACTIVE = "INACTIVOS", "Inactivos"
    DESIGN = "DISEÑO", "Diseño"


class ProductType(models.TextChoices):
    SHORTS = "Pantalonetas", "Pantalonetas"
    SHIRTS = "Camisas", "Camisas"
    HATS = "Sombreros", "Sombreros"
    SHOES = "Zapatos", "Zapatos"


class MaterialType(models.TextChoices):
    SUPPLIES = "Insumos", "Insumos"
    CONSUMABLES = "Consumibles", "Consumibles"
    FABRICS = "Telas", "Telas"
    THREADS = "Hilos", "Hilos"
    LABELS = "Marquillas", "Marquillas"


class UnitMeasure(models.TextChoices):
    UNIT = "UND", "Unidad"
    METER = "m", "Metros"
    KILOGRAM = "kg", "Kilogramos"