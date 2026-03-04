from decimal import Decimal

from django.test import TestCase

from apps.catalog.domain.calculators.product_cost import calculate_cost
from apps.catalog.models import Collection, Folder, Material, Product
from apps.catalog.services.cost_service import calculate_product_cost, update_product_cost


class ProductCostCalculatorUnitTests(TestCase):
    def test_calculate_cost_exact_sum(self):
        result = calculate_cost([Decimal("100.10"), Decimal("200.20"), Decimal("0.30")])
        self.assertEqual(result, Decimal("300.60"))


class ProductCostServiceIntegrationTests(TestCase):
    def setUp(self):
        folder = Folder.objects.create(name="Folder Cost")
        collection = Collection.objects.create(name="Collection Cost", folder=folder, status="ACTIVA")
        self.product = Product.objects.create(
            code="PTCOST00000000000001",
            name="Producto Cost",
            description="",
            status="DISEÑO",
            product_type="Camisas",
            stock=10,
            collection=collection,
        )
        self.material_a = Material.objects.create(
            code="MTCOST00000000000001",
            name="Material A",
            description="",
            unit_value=Decimal("10.00"),
            quantity=2,
            material_type="Insumos",
            unit_measure="UND",
        )
        self.material_b = Material.objects.create(
            code="MTCOST00000000000002",
            name="Material B",
            description="",
            unit_value=Decimal("5.50"),
            quantity=2,
            material_type="Insumos",
            unit_measure="UND",
        )

    def test_update_product_cost_persists_in_db(self):
        self.product.materials.add(self.material_a, self.material_b)
        self.product.refresh_from_db()

        self.assertEqual(self.product.production_cost, Decimal("15.50"))

    def test_remove_material_recalculates_cost(self):
        self.product.materials.add(self.material_a, self.material_b)
        self.product.materials.remove(self.material_b)
        self.product.refresh_from_db()

        self.assertEqual(self.product.production_cost, Decimal("10.00"))

    def test_clear_materials_sets_zero_cost(self):
        self.product.materials.add(self.material_a, self.material_b)
        self.product.materials.clear()
        self.product.refresh_from_db()

        self.assertEqual(self.product.production_cost, Decimal("0.00"))

    def test_calculate_product_cost_reads_orm_material_values(self):
        self.product.materials.add(self.material_a, self.material_b)

        result = calculate_product_cost(self.product.id)

        self.assertEqual(result, Decimal("15.50"))

    def test_update_product_cost_can_be_invoked_directly(self):
        self.product.materials.add(self.material_a)
        self.material_a.unit_value = Decimal("25.75")
        self.material_a.save(update_fields=["unit_value", "updated_at"])

        update_product_cost(self.product.id)
        self.product.refresh_from_db()

        self.assertEqual(self.product.production_cost, Decimal("25.75"))
