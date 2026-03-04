from decimal import Decimal
from unittest.mock import patch

from django.test import TestCase

from apps.catalog.domain.policies.initial_values import (
    initial_material_quantity,
    initial_material_value,
    initial_stock,
)
from apps.catalog.models import Collection, Folder, Material
from apps.catalog.services.material_service import create_material
from apps.catalog.services.product_service import create_product


class InitialValuesPolicyUnitTests(TestCase):
    @patch("apps.catalog.domain.policies.initial_values.random.randint", return_value=42)
    def test_initial_stock_range(self, _mock_randint):
        value = initial_stock()
        self.assertGreaterEqual(value, 1)
        self.assertLessEqual(value, 100)

    @patch("apps.catalog.domain.policies.initial_values.random.randint", return_value=1200)
    def test_initial_material_value_range(self, _mock_randint):
        value = initial_material_value()
        self.assertGreaterEqual(value, Decimal("500"))
        self.assertLessEqual(value, Decimal("5000"))

    @patch("apps.catalog.domain.policies.initial_values.random.randint", return_value=99)
    def test_initial_material_quantity_range(self, _mock_randint):
        value = initial_material_quantity()
        self.assertGreaterEqual(value, 0)
        self.assertLessEqual(value, 100)


class InitialValuesServiceIntegrationTests(TestCase):
    def setUp(self):
        self.folder = Folder.objects.create(name="Folder Políticas")
        self.collection = Collection.objects.create(name="Collection Políticas", folder=self.folder, status="ACTIVA")

    @patch("apps.catalog.services.product_service.initial_stock", return_value=77)
    @patch("apps.catalog.services.product_service.ensure_unique_product_code", return_value="PTPOLICY000000000001")
    def test_create_product_uses_initial_stock_when_missing(self, _mock_code, _mock_stock):
        product = create_product(
            name="Producto sin stock explícito",
            description="",
            status="DISEÑO",
            product_type="Camisas",
            stock=None,
            collection=self.collection,
        )

        self.assertEqual(product.stock, 77)

    @patch("apps.catalog.services.material_service.initial_material_quantity", return_value=33)
    @patch("apps.catalog.services.material_service.initial_material_value", return_value=Decimal("888"))
    @patch("apps.catalog.services.material_service.ensure_unique_material_code", return_value="MTPOLICY000000000001")
    def test_create_material_uses_initial_values_when_missing(self, _mock_code, _mock_value, _mock_quantity):
        material = create_material(
            name="Material sin valores explícitos",
            description="",
            unit_value=None,
            quantity=None,
            material_type="Insumos",
            unit_measure="UND",
        )

        self.assertEqual(material.unit_value, Decimal("888"))
        self.assertEqual(material.quantity, 33)

    @patch("apps.catalog.services.product_service.initial_stock", return_value=77)
    @patch("apps.catalog.services.product_service.ensure_unique_product_code", return_value="PTPOLICY000000000002")
    def test_create_product_respects_explicit_stock(self, _mock_code, _mock_stock):
        product = create_product(
            name="Producto con stock explícito",
            description="",
            status="DISEÑO",
            product_type="Camisas",
            stock=9,
            collection=self.collection,
        )

        self.assertEqual(product.stock, 9)

    @patch("apps.catalog.services.material_service.initial_material_quantity", return_value=33)
    @patch("apps.catalog.services.material_service.initial_material_value", return_value=Decimal("888"))
    @patch("apps.catalog.services.material_service.ensure_unique_material_code", return_value="MTPOLICY000000000002")
    def test_create_material_respects_explicit_values(self, _mock_code, _mock_value, _mock_quantity):
        material = create_material(
            name="Material con valores explícitos",
            description="",
            unit_value=Decimal("1200"),
            quantity=4,
            material_type="Insumos",
            unit_measure="UND",
        )

        self.assertEqual(material.unit_value, Decimal("1200"))
        self.assertEqual(material.quantity, 4)

    def test_material_is_available_depends_on_quantity(self):
        material = Material.objects.create(
            code="MTAVAIL0000000000001",
            name="Material Avail",
            description="",
            unit_value=Decimal("10.00"),
            quantity=0,
            material_type="Insumos",
            unit_measure="UND",
        )
        self.assertFalse(material.is_available)

        material.quantity = 5
        material.save(update_fields=["quantity", "updated_at"])
        material.refresh_from_db()
        self.assertTrue(material.is_available)
