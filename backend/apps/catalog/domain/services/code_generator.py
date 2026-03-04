from secrets import choice
from string import ascii_uppercase, digits


def _generate_code(prefix: str) -> str:
    """Descripción: Construye un código alfanumérico con prefijo fijo y longitud total de 20 caracteres.

    Argumentos:
        prefix: Prefijo obligatorio del código (por ejemplo PT o MT).

    Retorna:
        str: Código compuesto por prefijo + 18 caracteres alfanuméricos en mayúscula.
    """
    return prefix + "".join(choice(ascii_uppercase + digits) for _ in range(18))


def generate_product_code() -> str:
    """Descripción: Genera un código candidato para producto con prefijo PT.

    Argumentos:
        No aplica.

    Retorna:
        str: Código con formato PT + 18 caracteres alfanuméricos y longitud máxima 20.
    """
    return _generate_code("PT")


def generate_material_code() -> str:
    """Descripción: Genera un código candidato para material con prefijo MT.

    Argumentos:
        No aplica.

    Retorna:
        str: Código con formato MT + 18 caracteres alfanuméricos y longitud máxima 20.
    """
    return _generate_code("MT")
