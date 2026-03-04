from django.db.models.signals import m2m_changed
from django.dispatch import receiver

from apps.catalog.models import Product
from apps.catalog.services.cost_service import update_product_cost


@receiver(m2m_changed, sender=Product.materials.through)
def product_materials_changed(sender, instance, action, **kwargs):
    if action in ["post_add", "post_remove", "post_clear"]:
        update_product_cost(instance.id)
