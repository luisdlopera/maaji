def resolve_created_by(actor):
    """Descripción: Resuelve el usuario de auditoría para created_by desde un actor de entrada.

    Argumentos:
        actor: Entidad de usuario autenticable (request.user) o None.

    Retorna:
        object | None: Usuario autenticado para persistir en created_by o None si no aplica.
    """
    if actor is not None and getattr(actor, "is_authenticated", False):
        return actor
    return None
