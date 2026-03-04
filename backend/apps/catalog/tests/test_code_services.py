from decimal import Decimal
from unittest.mock import patch

from django.test import TestCase

from apps.catalog.domain.services.code_generator import generate_material_code, generate_product_code
from apps.catalog.models import Collection, Folder, Material, Product
from apps.catalog.services.code_service import ensure_unique_material_code, ensure_unique_product_code
from apps.catalog.services.material_service import create_material
from apps.catalog.services.product_service import create_product


class CodeGeneratorUnitTests(TestCase):
    def test_generate_product_code_prefix_and_length(self):
        code = generate_product_code()
        self.assertTrue(code.startswith("PT"))
        self.assertLessEqual(len(code), 20)
        self.assertEqual(len(code), 20)

    def test_generate_material_code_prefix_and_length(self):
        code = generate_material_code()
        self.assertTrue(code.startswith("MT"))
        self.assertLessEqual(len(code), 20)
        self.assertEqual(len(code), 20)


class CodeServiceCollisionIntegrationTests(TestCase):
    def setUp(self):
        self.folder = Folder.objects.create(name="Folder Colision")
        self.collection = Collection.objects.create(name="Collection Colision", folder=self.folder, status="ACTIVA")

    def test_ensure_unique_product_code_retries_on_collision(self):
        Product.objects.create(
            code="PTAAAAAAAAAAAAAAAAAA",
            name="Producto existente",
            description="",
            status="DISEÑO",
            product_type="Camisas",
            stock=1,
            collection=self.collection,
        )

        with patch(
            "apps.catalog.services.code_service.generate_product_code",
            side_effect=["PTAAAAAAAAAAAAAAAAAA", "PTBBBBBBBBBBBBBBBBBB"],
        ):
            code = ensure_unique_product_code()

        self.assertEqual(code, "PTBBBBBBBBBBBBBBBBBB")

    def test_ensure_unique_material_code_retries_on_collision(self):
        Material.objects.create(
            code="MTAAAAAAAAAAAAAAAAAA",
            name="Material existente",
            description="",
            unit_value=Decimal("1.00"),
            quantity=2,
            material_type="Insumos",
            unit_measure="UND",
        )

        with patch(
            "apps.catalog.services.code_service.generate_material_code",
            side_effect=["MTAAAAAAAAAAAAAAAAAA", "MTBBBBBBBBBBBBBBBBBB"],
        ):
            code = ensure_unique_material_code()

        self.assertEqual(code, "MTBBBBBBBBBBBBBBBBBB")

    def test_create_product_generates_code_only_when_empty(self):
        with patch("apps.catalog.services.product_service.ensure_unique_product_code", return_value="PTCCCCCCCCCCCCCCCCCC"):
            created = create_product(
                name="Producto con código",
                description="",
                status="DISEÑO",
                product_type="Camisas",
                stock=10,
                collection=self.collection,
                code="PTMANUAL123456789012",
            )

        self.assertEqual(created.code, "PTMANUAL123456789012")

    def test_create_material_generates_code_only_when_empty(self):
        with patch(
            "apps.catalog.services.material_service.ensure_unique_material_code",
            return_value="MTCCCCCCCCCCCCCCCCCC",
        ):
            created = create_material(
                name="Material con código",
                description="",
                unit_value=Decimal("9.00"),
                quantity=4,
                material_type="Insumos",
                unit_measure="UND",
                code="MTMANUAL123456789012",
            )

        self.assertEqual(created.code, "MTMANUAL123456789012")
