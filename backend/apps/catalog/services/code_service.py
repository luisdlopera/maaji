from apps.catalog.domain.services.code_generator import generate_material_code, generate_product_code
from apps.catalog.models import Material, Product


MAX_CODE_RETRIES = 5


def ensure_unique_product_code() -> str:
    """Descripción: Obtiene un código único de producto validando colisiones en base de datos.

    Argumentos:
        No aplica.

    Retorna:
        str: Código único para Product con prefijo PT y longitud máxima 20.
    """
    for _ in range(MAX_CODE_RETRIES):
        code = generate_product_code()
        if not Product.objects.filter(code=code).exists():
            return code
    raise RuntimeError("No fue posible generar un código único para Product en 5 intentos.")


def ensure_unique_material_code() -> str:
    """Descripción: Obtiene un código único de material validando colisiones en base de datos.

    Argumentos:
        No aplica.

    Retorna:
        str: Código único para Material con prefijo MT y longitud máxima 20.
    """
    for _ in range(MAX_CODE_RETRIES):
        code = generate_material_code()
        if not Material.objects.filter(code=code).exists():
            return code
    raise RuntimeError("No fue posible generar un código único para Material en 5 intentos.")
