from unittest.mock import MagicMock, patch

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.catalog.models import TaskRun


class MonitoringApiTests(APITestCase):
    @patch("apps.catalog.interfaces.views.Redis.from_url")
    def test_health_endpoint_returns_ok_when_db_and_redis_are_available(self, mock_redis_from_url):
        mock_redis_from_url.return_value.ping.return_value = True

        response = self.client.get(reverse("health-check"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["status"], "ok")
        self.assertTrue(response.data["db"]["ok"])
        self.assertTrue(response.data["redis"]["ok"])

    @patch("apps.catalog.interfaces.views.celery_app")
    def test_celery_health_endpoint_returns_broker_and_inspect_ping(self, mock_celery_app):
        mock_conn = MagicMock()
        mock_celery_app.connection_for_write.return_value = mock_conn
        mock_conn.ensure_connection.return_value = True
        mock_celery_app.control.inspect.return_value.ping.return_value = {"worker@node": {"ok": "pong"}}

        response = self.client.get(reverse("celery-health"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data["broker_reachable"])
        self.assertEqual(response.data["inspect_ping"], {"worker@node": {"ok": "pong"}})

    def test_recent_tasks_endpoint_returns_latest_runs(self):
        TaskRun.objects.create(task_id="task-1", task_type="recalc_products_for_material", status=TaskRun.Status.QUEUED)
        TaskRun.objects.create(task_id="task-2", task_type="recalc_products_for_material", status=TaskRun.Status.STARTED)

        response = self.client.get(reverse("recent-tasks"), data={"limit": 1})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["task_id"], "task-2")

    def test_recent_tasks_endpoint_validates_limit(self):
        response = self.client.get(reverse("recent-tasks"), data={"limit": "abc"})

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("limit", response.data)
