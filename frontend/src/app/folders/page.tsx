"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button, Input } from "@heroui/react";
import { Plus, Eye, Pencil, Trash2 } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { DataTable, Column } from "@/components/DataTable";
import { EntityFormModal, FormField } from "@/components/EntityFormModal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { StatusPill } from "@/components/StatusPill";
import { useToast } from "@/components/ToastProvider";
import { foldersApi } from "@/lib/api";
import { COLORS } from "@/lib/colors";
import { formatDate } from "@/lib/format";
import type { Folder } from "@/types/folder";

const BTN_STYLE: React.CSSProperties = {
  padding: "0.375rem",
  borderRadius: "0.5rem",
  border: "none",
  background: "transparent",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
};

export default function FoldersPage() {
  const router = useRouter();
  const { addToast } = useToast();

  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editTarget, setEditTarget] = useState<Folder | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Folder | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function loadFolders() {
    setLoading(true);
    setError(null);
    try {
      setFolders(await foldersApi.list());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al cargar carpetas");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadFolders(); }, []);

  const filtered = folders.filter((f) =>
    f.name.toLowerCase().includes(search.toLowerCase()),
  );

  async function handleCreate(data: Record<string, unknown>) {
    try {
      await foldersApi.create({ name: String(data.name), status: String(data.status) as "active" | "inactive" });
      addToast("Carpeta creada exitosamente", "success");
      loadFolders();
    } catch (e) {
      addToast(e instanceof Error ? e.message : "Error al crear", "error");
      throw e;
    }
  }

  async function handleEdit(data: Record<string, unknown>) {
    if (!editTarget) return;
    try {
      await foldersApi.update(editTarget.id, { name: String(data.name), status: String(data.status) as "active" | "inactive" });
      addToast("Carpeta actualizada", "success");
      setEditTarget(null);
      loadFolders();
    } catch (e) {
      addToast(e instanceof Error ? e.message : "Error al actualizar", "error");
      throw e;
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await foldersApi.delete(deleteTarget.id);
      addToast("Carpeta eliminada", "success");
      setDeleteTarget(null);
      loadFolders();
    } catch (e) {
      addToast(e instanceof Error ? e.message : "Error al eliminar", "error");
    } finally {
      setDeleting(false);
    }
  }

  const createFields: FormField[] = [
    { key: "name", label: "Nombre", type: "text", required: true, maxLength: 120, placeholder: "Ej: Temporada 2025" },
    { key: "status", label: "Estado", type: "select", options: [{ value: "active", label: "Activo" }, { value: "inactive", label: "Inactivo" }] },
  ];

  const editFields: FormField[] = [
    { key: "name", label: "Nombre", type: "text", required: true, maxLength: 120 },
    { key: "status", label: "Estado", type: "select", options: [{ value: "active", label: "Activo" }, { value: "inactive", label: "Inactivo" }] },
  ];

  const columns: Column<Folder>[] = [
    { key: "name", label: "Nombre", render: (row) => <span style={{ fontWeight: 600 }}>{row.name}</span> },
    { key: "status", label: "Estado", render: (row) => <StatusPill status={row.status} /> },
    { key: "created_at", label: "Creada", render: (row) => <span style={{ color: COLORS.textMuted }}>{formatDate(row.created_at)}</span> },
    {
      key: "actions", label: "Acciones", align: "right",
      render: (row) => (
        <div style={{ display: "flex", gap: "0.375rem", justifyContent: "flex-end" }}>
          <button
            title="Ver colecciones"
            style={{ ...BTN_STYLE, color: COLORS.infoText }}
            onClick={() => router.push(`/collections?folder_id=${row.id}`)}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = COLORS.infoSoft)}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}
          >
            <Eye size={15} />
          </button>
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
            Nueva Carpeta
          </Button>
        }
      />
      <main style={{ padding: "1.75rem" }}>
        <div style={{ marginBottom: "1rem", maxWidth: "22rem" }}>
          <Input
            placeholder="Buscar carpeta..."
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
            onRetry={loadFolders}
            emptyTitle="Sin carpetas"
            emptyDescription="Crea la primera carpeta para organizar tus colecciones."
            emptyActionLabel="Crear carpeta"
            onEmptyAction={() => setShowCreate(true)}
          />
        </div>
      </main>

      <EntityFormModal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        onSubmit={handleCreate}
        title="Nueva Carpeta"
        fields={createFields}
      />

      <EntityFormModal
        isOpen={!!editTarget}
        onClose={() => setEditTarget(null)}
        onSubmit={handleEdit}
        title="Editar Carpeta"
        fields={editFields}
        initialValues={(editTarget as unknown as Record<string, unknown>) ?? {}}
      />

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Eliminar carpeta"
        description={`¿Eliminar la carpeta "${deleteTarget?.name}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        loading={deleting}
        variant="danger"
      />
    </>
  );
}
