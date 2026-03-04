from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.catalog.models import Collection, Folder, Material, Product
from apps.catalog.services.recalculation_service import recalc_products_for_material


User = get_user_model()


class CatalogApiServiceIntegrationTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="catalog-user", password="test-pass-123")
        self.folder = Folder.objects.create(name="Folder Test")
        self.collection = Collection.objects.create(
            name="Collection Test",
            folder=self.folder,
            status="ACTIVA",
        )

    def test_create_product_with_materials_sets_created_by_and_recalculates_cost(self):
        self.client.force_authenticate(user=self.user)

        material_1 = Material.objects.create(
            code="MTAPI000000000000001",
            name="Tela A",
            description="Tela principal",
            unit_value=Decimal("10.00"),
            quantity=30,
            material_type="Telas",
            unit_measure="m",
        )
        material_2 = Material.objects.create(
            code="MTAPI000000000000002",
            name="Hilo B",
            description="Hilo resistente",
            unit_value=Decimal("5.50"),
            quantity=20,
            material_type="Hilos",
            unit_measure="UND",
        )

        payload = {
            "name": "Producto Demo",
            "description": "Creado por API",
            "product_type": "Camisas",
            "status": "DISEÑO",
            "stock": 12,
            "collection": self.collection.id,
            "materials": [material_1.id, material_2.id],
        }

        response = self.client.post(reverse("product-list"), data=payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        product = Product.objects.get(id=response.data["id"])
        self.assertEqual(product.created_by, self.user)
        self.assertEqual(product.materials.count(), 2)
        self.assertEqual(product.production_cost, Decimal("15.50"))

    def test_update_product_materials_synchronizes_relations_and_cost(self):
        self.client.force_authenticate(user=self.user)

        material_1 = Material.objects.create(
            code="MTAPI000000000000003",
            name="Tela C",
            description="Tela",
            unit_value=Decimal("8.00"),
            quantity=40,
            material_type="Telas",
            unit_measure="m",
        )
        material_2 = Material.objects.create(
            code="MTAPI000000000000004",
            name="Insumo D",
            description="Insumo",
            unit_value=Decimal("3.00"),
            quantity=15,
            material_type="Insumos",
            unit_measure="UND",
        )
        material_3 = Material.objects.create(
            code="MTAPI000000000000005",
            name="Consumible E",
            description="Consumible",
            unit_value=Decimal("2.00"),
            quantity=10,
            material_type="Consumibles",
            unit_measure="kg",
        )

        create_response = self.client.post(
            reverse("product-list"),
            data={
                "name": "Producto Update",
                "description": "Inicial",
                "product_type": "Camisas",
                "status": "ACTIVOS",
                "stock": 7,
                "collection": self.collection.id,
                "materials": [material_1.id, material_2.id],
            },
            format="json",
        )
        self.assertEqual(create_response.status_code, status.HTTP_201_CREATED)
        product_id = create_response.data["id"]

        patch_response = self.client.patch(
            reverse("product-detail", kwargs={"pk": product_id}),
            data={"materials": [material_3.id]},
            format="json",
        )

        self.assertEqual(patch_response.status_code, status.HTTP_200_OK)
        product = Product.objects.get(pk=product_id)
        self.assertEqual(list(product.materials.values_list("id", flat=True)), [material_3.id])
        self.assertEqual(product.production_cost, Decimal("2.00"))

    def test_create_material_without_auth_keeps_created_by_null(self):
        payload = {
            "name": "Material Público",
            "description": "Sin auth",
            "unit_value": "11.25",
            "quantity": 5,
            "material_type": "Marquillas",
            "unit_measure": "UND",
        }

        response = self.client.post(reverse("material-list"), data=payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        material = Material.objects.get(id=response.data["id"])
        self.assertIsNone(material.created_by)

    @patch("apps.catalog.services.product_service.initial_stock", return_value=66)
    def test_create_product_without_stock_applies_policy_default(self, _mock_initial_stock):
        self.client.force_authenticate(user=self.user)

        response = self.client.post(
            reverse("product-list"),
            data={
                "name": "Producto sin stock",
                "description": "Debe usar política",
                "product_type": "Camisas",
                "status": "DISEÑO",
                "collection": self.collection.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        product = Product.objects.get(id=response.data["id"])
        self.assertEqual(product.stock, 66)

    @patch("apps.catalog.services.material_service.initial_material_quantity", return_value=12)
    @patch("apps.catalog.services.material_service.initial_material_value", return_value=Decimal("777"))
    def test_create_material_without_values_applies_policy_defaults(self, _mock_value, _mock_quantity):
        response = self.client.post(
            reverse("material-list"),
            data={
                "name": "Material sin valores",
                "description": "Debe usar políticas",
                "material_type": "Insumos",
                "unit_measure": "UND",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        material = Material.objects.get(id=response.data["id"])
        self.assertEqual(material.unit_value, Decimal("777"))
        self.assertEqual(material.quantity, 12)

    def test_filter_collections_by_folder_id(self):
        other_folder = Folder.objects.create(name="Folder Other")
        Collection.objects.create(name="Collection Other", folder=other_folder, status="ACTIVA")

        response = self.client.get(reverse("collection-list"), data={"folder_id": self.folder.id})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.data["results"]
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["folder"], self.folder.id)

    def test_filter_products_by_collection_status_and_type(self):
        other_collection = Collection.objects.create(name="Collection Other", folder=self.folder, status="ACTIVA")
        Product.objects.create(
            code="PTFILTER000000000001",
            name="Producto A",
            description="",
            status="DISEÑO",
            product_type="Camisas",
            stock=4,
            collection=self.collection,
        )
        Product.objects.create(
            code="PTFILTER000000000002",
            name="Producto B",
            description="",
            status="ACTIVOS",
            product_type="Zapatos",
            stock=4,
            collection=other_collection,
        )

        response = self.client.get(
            reverse("product-list"),
            data={
                "collection_id": self.collection.id,
                "status": "DISEÑO",
                "type": "Camisas",
            },
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.data["results"]
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["collection"], self.collection.id)
        self.assertEqual(results[0]["status"], "DISEÑO")
        self.assertEqual(results[0]["product_type"], "Camisas")

    def test_filter_materials_by_type_and_is_available(self):
        Material.objects.create(
            code="MTFILTER00000000001",
            name="Tela Disponible",
            description="",
            unit_value=Decimal("10.00"),
            quantity=5,
            material_type="Telas",
            unit_measure="m",
        )
        Material.objects.create(
            code="MTFILTER00000000002",
            name="Tela No Disponible",
            description="",
            unit_value=Decimal("10.00"),
            quantity=0,
            material_type="Telas",
            unit_measure="m",
        )

        response = self.client.get(
            reverse("material-list"),
            data={"type": "Telas", "is_available": "true"},
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.data["results"]
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["name"], "Tela Disponible")
        self.assertTrue(results[0]["is_available"])

    def test_ordering_products_by_name(self):
        Product.objects.create(
            code="PTORDER0000000000001",
            name="Producto Z",
            description="",
            status="DISEÑO",
            product_type="Camisas",
            stock=4,
            collection=self.collection,
        )
        Product.objects.create(
            code="PTORDER0000000000002",
            name="Producto A",
            description="",
            status="DISEÑO",
            product_type="Camisas",
            stock=4,
            collection=self.collection,
        )

        response = self.client.get(reverse("product-list"), data={"ordering": "name"})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        names = [item["name"] for item in response.data["results"]]
        self.assertEqual(names[:2], ["Producto A", "Producto Z"])

    def test_invalid_filter_values_return_clear_errors(self):
        collections_response = self.client.get(reverse("collection-list"), data={"folder_id": "abc"})
        self.assertEqual(collections_response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("folder_id", collections_response.data)

        materials_response = self.client.get(reverse("material-list"), data={"is_available": "maybe"})
        self.assertEqual(materials_response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("is_available", materials_response.data)

    def test_nonexistent_related_ids_return_clear_errors(self):
        collection_response = self.client.post(
            reverse("collection-list"),
            data={"name": "Invalid Collection", "status": "ACTIVA", "folder": 999999},
            format="json",
        )
        self.assertEqual(collection_response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("folder", collection_response.data)

        product_response = self.client.post(
            reverse("product-list"),
            data={
                "name": "Invalid Product",
                "description": "",
                "product_type": "Camisas",
                "status": "DISEÑO",
                "collection": 999999,
                "materials": [999998],
            },
            format="json",
        )
        self.assertEqual(product_response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("collection", product_response.data)

    def test_pagination_returns_standard_metadata(self):
        for index in range(12):
            Folder.objects.create(name=f"Folder {index:02d}")

        response = self.client.get(reverse("folder-list"), data={"page": 1, "page_size": 5})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("count", response.data)
        self.assertIn("next", response.data)
        self.assertIn("previous", response.data)
        self.assertIn("results", response.data)
        self.assertEqual(response.data["count"], 13)
        self.assertEqual(len(response.data["results"]), 5)
        self.assertIsNotNone(response.data["next"])
        self.assertIsNone(response.data["previous"])

    def test_pagination_second_page_has_previous_link(self):
        for index in range(11):
            Folder.objects.create(name=f"Paged Folder {index:02d}")

        response = self.client.get(reverse("folder-list"), data={"page": 2, "page_size": 5})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["results"]), 5)
        self.assertIsNotNone(response.data["previous"])

    def test_pagination_page_size_is_capped_by_max_page_size(self):
        for index in range(150):
            Folder.objects.create(name=f"Cap Folder {index:03d}")

        response = self.client.get(reverse("folder-list"), data={"page": 1, "page_size": 500})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 151)
        self.assertEqual(len(response.data["results"]), 100)

    @patch("apps.catalog.infrastructure.tasks.recalc_products_for_material_task.delay")
    def test_smoke_e2e_create_chain_and_enqueue_recalculation(self, mock_delay):
        mock_delay.return_value.id = "task-smoke-123"
        self.client.force_authenticate(user=self.user)

        folder_response = self.client.post(
            reverse("folder-list"),
            data={"name": "Smoke Folder", "is_active": True},
            format="json",
        )
        self.assertEqual(folder_response.status_code, status.HTTP_201_CREATED)
        folder_id = folder_response.data["id"]

        collection_response = self.client.post(
            reverse("collection-list"),
            data={"name": "Smoke Collection", "status": "ACTIVA", "folder": folder_id},
            format="json",
        )
        self.assertEqual(collection_response.status_code, status.HTTP_201_CREATED)
        collection_id = collection_response.data["id"]

        material_a_response = self.client.post(
            reverse("material-list"),
            data={
                "name": "Smoke Material A",
                "description": "",
                "material_type": "Insumos",
                "unit_measure": "UND",
                "unit_value": "10.00",
                "quantity": 10,
            },
            format="json",
        )
        material_b_response = self.client.post(
            reverse("material-list"),
            data={
                "name": "Smoke Material B",
                "description": "",
                "material_type": "Insumos",
                "unit_measure": "UND",
                "unit_value": "5.00",
                "quantity": 10,
            },
            format="json",
        )
        self.assertEqual(material_a_response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(material_b_response.status_code, status.HTTP_201_CREATED)
        material_a_id = material_a_response.data["id"]
        material_b_id = material_b_response.data["id"]

        product_response = self.client.post(
            reverse("product-list"),
            data={
                "name": "Smoke Product",
                "description": "",
                "product_type": "Camisas",
                "status": "DISEÑO",
                "stock": 10,
                "collection": collection_id,
                "materials": [material_a_id, material_b_id],
            },
            format="json",
        )
        self.assertEqual(product_response.status_code, status.HTTP_201_CREATED)
        product_id = product_response.data["id"]

        product = Product.objects.get(id=product_id)
        self.assertEqual(product.production_cost, Decimal("15.00"))

        patch_material_response = self.client.patch(
            reverse("material-detail", kwargs={"pk": material_a_id}),
            data={"unit_value": "20.00"},
            format="json",
        )
        self.assertEqual(patch_material_response.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_material_response.headers.get("X-Recalc-Task-Id"), "task-smoke-123")

        recalc_products_for_material(material_a_id)
        product.refresh_from_db()
        self.assertEqual(product.production_cost, Decimal("25.00"))
