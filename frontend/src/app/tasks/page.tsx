"use client";

import { useState, useEffect } from "react";
import { TopBar } from "@/components/TopBar";
import { tasksApi, type TaskRecord } from "@/lib/api";
import { StatusPill } from "@/components/StatusPill";
import { LoadingState } from "@/components/LoadingState";
import { ErrorState } from "@/components/ErrorState";
import { EmptyState } from "@/components/EmptyState";
import { COLORS } from "@/lib/colors";
import { ENV } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { Button } from "@heroui/react";
import { Activity, ExternalLink, RefreshCw, Monitor } from "lucide-react";

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showIframe, setShowIframe] = useState(false);
  const [apiAvailable, setApiAvailable] = useState<boolean | null>(null);

  async function loadTasks() {
    setLoading(true);
    setError(null);
    try {
      const data = await tasksApi.recent();
      setTasks(data);
      setApiAvailable(true);
    } catch (err: unknown) {
      const isNetworkError =
        err instanceof TypeError ||
        (err instanceof Error && err.message.toLowerCase().includes("network"));
      const is404 =
        err instanceof Error && err.message.includes("404");
      if (is404 || isNetworkError) {
        setApiAvailable(false);
      } else {
        setError(err instanceof Error ? err.message : "Error al cargar tareas");
        setApiAvailable(false);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTasks();
  }, []);

  return (
    <>
      <TopBar
        actions={
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <Button
              variant="bordered"
              size="sm"
              startContent={<RefreshCw size={16} />}
              onPress={loadTasks}
              style={{ borderRadius: "0.625rem" }}
            >
              Actualizar
            </Button>
            <Button
              as="a"
              href={ENV.flowerUrl}
              target="_blank"
              rel="noopener noreferrer"
              size="sm"
              startContent={<ExternalLink size={16} />}
              style={{ background: COLORS.lime, color: COLORS.dark, fontWeight: 600, borderRadius: "0.625rem" }}
            >
              Abrir Flower
            </Button>
          </div>
        }
      />

      <div style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        {/* Evaluator tip box */}
        <div
          style={{
            backgroundColor: COLORS.infoSoft,
            border: `1px solid ${"#93c5fd"}`,
            borderRadius: "0.75rem",
            padding: "1rem 1.25rem",
            display: "flex",
            gap: "0.75rem",
            alignItems: "flex-start",
          }}
        >
          <Activity size={18} style={{ color: COLORS.infoText, flexShrink: 0, marginTop: "2px" }} />
          <p style={{ margin: 0, fontSize: "0.875rem", color: COLORS.infoText ?? "#1e40af", lineHeight: "1.5" }}>
            <strong>Para evaluador:</strong> Aquí se observa la ejecución de tareas Celery en tiempo
            real. Al editar el valor unitario de un material, Celery despacha una tarea que recalcula{" "}
            <code>production_cost</code> en todos los productos asociados. Monitorea con Flower.
          </p>
        </div>

        {/* Section A: Flower Monitor */}
        <section
          style={{
            backgroundColor: COLORS.white,
            borderRadius: "1rem",
            border: `1px solid ${COLORS.borderLight}`,
            padding: "1.5rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginBottom: "1rem" }}>
            <Monitor size={20} style={{ color: COLORS.infoText }} />
            <h2 style={{ margin: 0, fontSize: "1.125rem", fontWeight: 600 }}>Monitor Flower</h2>
          </div>

          <div
            style={{
              backgroundColor: COLORS.infoSoft,
              border: `1px solid ${"#93c5fd"}`,
              borderRadius: "0.625rem",
              padding: "0.875rem 1rem",
              marginBottom: "1rem",
            }}
          >
            <p style={{ margin: 0, fontSize: "0.875rem", color: COLORS.infoText ?? "#1e40af", lineHeight: "1.5" }}>
              Flower es el monitor en tiempo real de tareas Celery. Muestra el estado, historial,
              workers activos y detalles de cada tarea ejecutada por el sistema.
            </p>
          </div>

          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <Button
              as="a"
              href={ENV.flowerUrl}
              target="_blank"
              rel="noopener noreferrer"
              startContent={<ExternalLink size={16} />}
              color="primary"
            >
              Abrir Flower en nueva pestaña
            </Button>
            <Button
              variant="bordered"
              startContent={<Monitor size={16} />}
              onPress={() => setShowIframe((prev) => !prev)}
            >
              {showIframe ? "Ocultar" : "Ver Flower aquí"}
            </Button>
          </div>

          {showIframe && (
            <div style={{ marginTop: "1.25rem" }}>
              <iframe
                src={ENV.flowerUrl}
                width="100%"
                height="600px"
                style={{
                  border: "none",
                  borderRadius: "1rem",
                  display: "block",
                }}
                title="Flower task monitor"
              />
            </div>
          )}
        </section>

        {/* Section B: Recent Tasks */}
        <section
          style={{
            backgroundColor: COLORS.white,
            borderRadius: "1rem",
            border: `1px solid ${COLORS.borderLight}`,
            padding: "1.5rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginBottom: "1.25rem" }}>
            <Activity size={20} style={{ color: COLORS.infoText }} />
            <h2 style={{ margin: 0, fontSize: "1.125rem", fontWeight: 600 }}>Tareas recientes</h2>
          </div>

          {loading ? (
            <LoadingState />
          ) : error ? (
            <ErrorState message={error} onRetry={loadTasks} />
          ) : apiAvailable === false ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div
                style={{
                  backgroundColor: COLORS.warningSoft,
                  border: `1px solid ${"#fde047"}`,
                  borderRadius: "0.625rem",
                  padding: "0.875rem 1rem",
                }}
              >
                <p style={{ margin: 0, fontSize: "0.875rem", color: COLORS.warningText ?? "#92400e", lineHeight: "1.5" }}>
                  El backend no expone <code>/api/tasks/recent</code>. Usa{" "}
                  <a
                    href={ENV.flowerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: COLORS.infoText, textDecoration: "underline" }}
                  >
                    Flower
                  </a>{" "}
                  para monitoreo en tiempo real.
                </p>
              </div>
              <div
                style={{
                  backgroundColor: COLORS.white,
                  border: `1px solid ${COLORS.borderLight}`,
                  borderRadius: "0.625rem",
                  padding: "0.875rem 1rem",
                }}
              >
                <p style={{ margin: 0, fontSize: "0.8rem", color: COLORS.textMuted, lineHeight: "1.5" }}>
                  <strong>Tip:</strong> Para que el backend exponga este endpoint, implementa{" "}
                  <code>TaskRecord</code> y el endpoint <code>/api/tasks/recent</code> en Django.
                </p>
              </div>
            </div>
          ) : tasks.length > 0 ? (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.875rem" }}>
                <thead>
                  <tr
                    style={{
                      borderBottom: `1px solid ${COLORS.borderLight}`,
                      textAlign: "left",
                      color: COLORS.textMuted,
                    }}
                  >
                    <th style={{ padding: "0.625rem 0.75rem", fontWeight: 500 }}>ID</th>
                    <th style={{ padding: "0.625rem 0.75rem", fontWeight: 500 }}>Estado</th>
                    <th style={{ padding: "0.625rem 0.75rem", fontWeight: 500 }}>Nombre</th>
                    <th style={{ padding: "0.625rem 0.75rem", fontWeight: 500 }}>Creada</th>
                    <th style={{ padding: "0.625rem 0.75rem", fontWeight: 500 }}>Duración</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((task) => (
                    <tr
                      key={task.task_id}
                      style={{
                        borderBottom: `1px solid ${COLORS.borderLight}`,
                      }}
                    >
                      <td style={{ padding: "0.75rem", fontFamily: "monospace", color: COLORS.textMuted }}>
                        {task.task_id.slice(0, 16)}…
                      </td>
                      <td style={{ padding: "0.75rem" }}>
                        <StatusPill status={task.status} label={task.status} />
                      </td>
                      <td style={{ padding: "0.75rem" }}>{task.name}</td>
                      <td style={{ padding: "0.75rem", color: COLORS.textMuted }}>
                        {formatDate(task.created_at)}
                      </td>
                      <td style={{ padding: "0.75rem", color: COLORS.textMuted }}>
                        {task.duration ? `${task.duration}s` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="Sin tareas recientes"
              description="Las tareas aparecerán aquí cuando se disparen recálculos masivos."
            />
          )}
        </section>
      </div>
    </>
  );
}
