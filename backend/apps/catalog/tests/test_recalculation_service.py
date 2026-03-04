from decimal import Decimal
from unittest.mock import Mock, patch

from django.test import TestCase

from apps.catalog.models import Collection, Folder, Material, Product
from apps.catalog.services.material_service import update_material
from apps.catalog.services.recalculation_service import recalc_products_for_material
from apps.catalog.services.recalculation_service import request_recalc_for_material


class MaterialRecalculationTriggerTests(TestCase):
    def setUp(self):
        folder = Folder.objects.create(name="Folder Recalc")
        self.collection = Collection.objects.create(name="Collection Recalc", folder=folder, status="ACTIVA")
        self.material = Material.objects.create(
            code="MTRECALC000000000001",
            name="Material Recalc",
            description="",
            unit_value=Decimal("100.00"),
            quantity=10,
            material_type="Insumos",
            unit_measure="UND",
        )

    @patch("apps.catalog.services.material_service.request_recalc_for_material")
    def test_update_material_enqueues_recalc_only_when_unit_value_changes(self, mock_request):
        update_material(material=self.material, unit_value=Decimal("100.00"))
        mock_request.assert_not_called()

        update_material(material=self.material, unit_value=Decimal("120.00"))
        mock_request.assert_called_once_with(self.material.id)


class RecalculationServiceUnitTests(TestCase):
    @patch("apps.catalog.infrastructure.tasks.recalc_products_for_material_task.delay")
    def test_request_recalc_for_material_returns_task_id(self, mock_delay):
        mock_delay.return_value = Mock(id="task-123")

        task_id = request_recalc_for_material(99)

        self.assertEqual(task_id, "task-123")
        mock_delay.assert_called_once_with(99)


class RecalculationServiceIntegrationTests(TestCase):
    def setUp(self):
        folder = Folder.objects.create(name="Folder Batch")
        collection = Collection.objects.create(name="Collection Batch", folder=folder, status="ACTIVA")

        self.material_target = Material.objects.create(
            code="MTBATCH0000000000001",
            name="Material Target",
            description="",
            unit_value=Decimal("5.00"),
            quantity=10,
            material_type="Insumos",
            unit_measure="UND",
        )
        self.material_other = Material.objects.create(
            code="MTBATCH0000000000002",
            name="Material Other",
            description="",
            unit_value=Decimal("2.00"),
            quantity=10,
            material_type="Insumos",
            unit_measure="UND",
        )

        self.product_a = Product.objects.create(
            code="PTBATCH0000000000001",
            name="Product A",
            description="",
            status="DISEÑO",
            product_type="Camisas",
            stock=3,
            collection=collection,
        )
        self.product_b = Product.objects.create(
            code="PTBATCH0000000000002",
            name="Product B",
            description="",
            status="DISEÑO",
            product_type="Camisas",
            stock=3,
            collection=collection,
        )
        self.product_unrelated = Product.objects.create(
            code="PTBATCH0000000000003",
            name="Product C",
            description="",
            status="DISEÑO",
            product_type="Camisas",
            stock=3,
            collection=collection,
        )

        self.product_a.materials.add(self.material_target)
        self.product_b.materials.add(self.material_target, self.material_other)
        self.product_unrelated.materials.add(self.material_other)

    def test_recalc_products_for_material_updates_only_associated_products(self):
        self.material_target.unit_value = Decimal("10.00")
        self.material_target.save(update_fields=["unit_value", "updated_at"])

        recalc_products_for_material(self.material_target.id)

        self.product_a.refresh_from_db()
        self.product_b.refresh_from_db()
        self.product_unrelated.refresh_from_db()

        self.assertEqual(self.product_a.production_cost, Decimal("10.00"))
        self.assertEqual(self.product_b.production_cost, Decimal("12.00"))
        self.assertEqual(self.product_unrelated.production_cost, Decimal("2.00"))
