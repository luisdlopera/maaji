from decimal import Decimal

from apps.catalog.domain.calculators.product_cost import calculate_cost
from apps.catalog.models import Product


def calculate_product_cost(product_id: int) -> Decimal:
    """Descripción: Calcula el costo de un producto a partir de los unit_value de sus materiales relacionados.

    Argumentos:
        product_id: Identificador del producto a calcular.

    Retorna:
        Decimal: Costo total calculado para el producto.
    """
    product = Product.objects.prefetch_related("materials").get(pk=product_id)
    material_values = [material.unit_value for material in product.materials.all()]
    return calculate_cost(material_values)


def update_product_cost(product_id: int) -> None:
    """Descripción: Recalcula y persiste production_cost para un producto específico.

    Argumentos:
        product_id: Identificador del producto a actualizar.

    Retorna:
        None: No retorna valor; persiste production_cost en base de datos.
    """
    product = Product.objects.get(pk=product_id)
    product.production_cost = calculate_product_cost(product_id)
    product.save(update_fields=["production_cost", "updated_at"])
