from decimal import Decimal
import random


def initial_stock() -> int:
    """Descripción: Genera el stock inicial para un producto en creación.

    Argumentos:
        No aplica.

    Retorna:
        int: Valor entero en el rango de 1 a 100.
    """
    return random.randint(1, 100)


def initial_material_value() -> Decimal:
    """Descripción: Genera el valor unitario inicial para un material en creación.

    Argumentos:
        No aplica.

    Retorna:
        Decimal: Valor decimal en el rango de 500 a 5000.
    """
    return Decimal(random.randint(500, 5000))


def initial_material_quantity() -> int:
    """Descripción: Genera la cantidad inicial para un material en creación.

    Argumentos:
        No aplica.

    Retorna:
        int: Valor entero en el rango de 0 a 100.
    """
    return random.randint(0, 100)
