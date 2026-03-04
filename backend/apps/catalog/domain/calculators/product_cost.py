from decimal import Decimal


def calculate_cost(material_values: list[Decimal]) -> Decimal:
    """Descripción: Calcula el costo total de producción sumando valores unitarios de materiales.

    Argumentos:
        material_values: Lista de valores unitarios de materiales a sumar.

    Retorna:
        Decimal: Resultado de la suma total, o Decimal('0.00') si la lista está vacía.
    """
    total = sum(material_values, Decimal("0.00"))
    return total.quantize(Decimal("0.01"))
