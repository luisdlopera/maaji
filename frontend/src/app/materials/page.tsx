"use client";

import { useState, useEffect } from "react";
import { Button, Input } from "@heroui/react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { DataTable, Column } from "@/components/DataTable";
import { EntityFormModal, FormField } from "@/components/EntityFormModal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { StatusPill } from "@/components/StatusPill";
import { useToast } from "@/components/ToastProvider";
import { materialsApi } from "@/lib/api";
import { COLORS } from "@/lib/colors";
import { formatCOP, formatDate } from "@/lib/format";
import type { Material } from "@/types/material";

const BTN_STYLE: React.CSSProperties = {
  padding: "0.375rem",
  borderRadius: "0.5rem",
  border: "none",
  background: "transparent",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
};

export default function MaterialsPage() {
  const { addToast } = useToast();
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editTarget, setEditTarget] = useState<Material | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Material | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function loadMaterials() {
    setLoading(true);
    setError(null);
    try {
      setMaterials(await materialsApi.list());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al cargar materiales");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadMaterials(); }, []);

  const filtered = materials.filter((m) =>
    m.name.toLowerCase().includes(search.toLowerCase()),
  );

  async function handleCreate(data: Record<string, unknown>) {
    try {
      await materialsApi.create({
        name: String(data.name),
        unit_value: Number(data.unit_value),
        quantity: Number(data.quantity),
        available: !!data.available,
      });
      addToast("Material creado exitosamente", "success");
      loadMaterials();
    } catch (e) {
      addToast(e instanceof Error ? e.message : "Error al crear", "error");
      throw e;
    }
  }

  async function handleEdit(data: Record<string, unknown>) {
    if (!editTarget) return;
    try {
      await materialsApi.update(editTarget.id, {
        name: String(data.name),
        unit_value: Number(data.unit_value),
        quantity: Number(data.quantity),
        available: !!data.available,
      });
      addToast("Material actualizado. Se disparó recálculo de productos asociados.", "success");
      setEditTarget(null);
      loadMaterials();
    } catch (e) {
      addToast(e instanceof Error ? e.message : "Error al actualizar", "error");
      throw e;
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await materialsApi.delete(deleteTarget.id);
      addToast("Material eliminado", "success");
      setDeleteTarget(null);
      loadMaterials();
    } catch (e) {
      addToast(e instanceof Error ? e.message : "Error al eliminar", "error");
    } finally {
      setDeleting(false);
    }
  }

  const createFields: FormField[] = [
    { key: "name",       label: "Nombre",               type: "text",    required: true, maxLength: 120 },
    { key: "unit_value", label: "Valor unitario (COP)",  type: "number",  required: true, min: 0, placeholder: "0" },
    { key: "quantity",   label: "Cantidad",              type: "number",  required: true, min: 0, placeholder: "0" },
    { key: "available",  label: "Disponible",            type: "boolean" },
  ];

  const editFields: FormField[] = [
    { key: "name",       label: "Nombre",              type: "text",    required: true, maxLength: 120 },
    {
      key: "unit_value",
      label: "Valor unitario (COP)",
      type: "number",
      required: true,
      min: 0,
      warning:
        "Modificar el valor unitario disparará una tarea asíncrona que recalculará el costo de producción de todos los productos que usan este material.",
    },
    { key: "quantity",  label: "Cantidad",             type: "number",  required: true, min: 0 },
    { key: "available", label: "Disponible",           type: "boolean" },
  ];

  const columns: Column<Material>[] = [
    { key: "name",       label: "Material",          render: (r) => <span style={{ fontWeight: 600 }}>{r.name}</span> },
    { key: "unit_value", label: "Valor unitario",    render: (r) => <span style={{ fontWeight: 700, color: COLORS.dark }}>{formatCOP(r.unit_value)}</span> },
    { key: "quantity",   label: "Cantidad",          render: (r) => <span>{r.quantity} u</span> },
    {
      key: "available",
      label: "Disponibilidad",
      render: (r) => (
        <StatusPill
          status={r.available ? "available" : "unavailable"}
          label={r.available ? "Disponible" : "No disponible"}
        />
      ),
    },
    { key: "updated_at", label: "Actualizado",       render: (r) => <span style={{ color: COLORS.textMuted }}>{formatDate(r.updated_at)}</span> },
    {
      key: "actions", label: "Acciones", align: "right",
      render: (row) => (
        <div style={{ display: "flex", gap: "0.375rem", justifyContent: "flex-end" }}>
          <button
            title="Editar"
            style={{ ...BTN_STYLE, color: COLORS.textSub }}
            onClick={() => setEditTarget(row)}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = COLORS.limeSoft)}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}
          >
            <Pencil size={15} />
          </button>
          <button
            title="Eliminar"
            style={{ ...BTN_STYLE, color: COLORS.errorText }}
            onClick={() => setDeleteTarget(row)}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = COLORS.errorSoft)}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <TopBar
        actions={
          <Button
            onPress={() => setShowCreate(true)}
            size="sm"
            startContent={<Plus size={15} />}
            style={{ background: COLORS.lime, color: COLORS.dark, fontWeight: 600, borderRadius: "0.625rem" }}
          >
            Nuevo Material
          </Button>
        }
      />
      <main style={{ padding: "1.75rem" }}>
        {/* Async context banner */}
        <div
          style={{
            background: COLORS.infoSoft,
            border: `1px solid ${COLORS.infoText}30`,
            borderRadius: "0.75rem",
            padding: "0.625rem 1rem",
            marginBottom: "1rem",
            fontSize: "0.8125rem",
            color: COLORS.infoText,
          }}
        >
          Al editar el <strong>valor unitario</strong>, Celery dispara una tarea asíncrona que
          recalcula <code>production_cost</code> en todos los productos asociados.
          Monitorea en&nbsp;
          <a href="/tasks" style={{ color: COLORS.infoText, fontWeight: 600 }}>
            Centro de Tareas
          </a>.
        </div>

        <div style={{ marginBottom: "1rem", maxWidth: "22rem" }}>
          <Input
            placeholder="Buscar material..."
            value={search}
            onValueChange={setSearch}
            size="sm"
            isClearable
            onClear={() => setSearch("")}
          />
        </div>

        <div
          style={{
            background: COLORS.white,
            border: `1px solid ${COLORS.borderLight}`,
            borderRadius: "1rem",
            overflow: "hidden",
          }}
        >
          <DataTable
            columns={columns}
            data={filtered}
            rowKey={(r) => r.id}
            loading={loading}
            error={error}
            onRetry={loadMaterials}
            emptyTitle="Sin materiales"
            emptyDescription="Agrega materiales con sus valores unitarios para calcular costos."
            emptyActionLabel="Agregar material"
            onEmptyAction={() => setShowCreate(true)}
          />
        </div>
      </main>

      <EntityFormModal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        onSubmit={handleCreate}
        title="Nuevo Material"
        fields={createFields}
      />

      <EntityFormModal
        isOpen={!!editTarget}
        onClose={() => setEditTarget(null)}
        onSubmit={handleEdit}
        title="Editar Material"
        fields={editFields}
        initialValues={(editTarget as unknown as Record<string, unknown>) ?? {}}
        submitLabel="Guardar cambios"
      />

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Eliminar material"
        description={`¿Eliminar "${deleteTarget?.name}"? Los productos que lo usan podrán quedar sin material asociado.`}
        confirmLabel="Eliminar"
        loading={deleting}
        variant="danger"
      />
    </>
  );
}
