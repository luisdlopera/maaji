"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Input } from "@heroui/react";
import { Plus, Eye, Pencil, Trash2 } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { DataTable, Column } from "@/components/DataTable";
import { EntityFormModal, FormField } from "@/components/EntityFormModal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { StatusPill } from "@/components/StatusPill";
import { useToast } from "@/components/ToastProvider";
import { collectionsApi, foldersApi } from "@/lib/api";
import { COLORS } from "@/lib/colors";
import { formatDate } from "@/lib/format";
import type { Folder } from "@/types/folder";
import type { Collection } from "@/types/collection";

const BTN_STYLE: React.CSSProperties = {
  padding: "0.375rem",
  borderRadius: "0.5rem",
  border: "none",
  background: "transparent",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
};

function CollectionsInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { addToast } = useToast();

  const [collections, setCollections] = useState<Collection[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [folderFilter, setFolderFilter] = useState(searchParams.get("folder_id") ?? "");
  const [showCreate, setShowCreate] = useState(false);
  const [editTarget, setEditTarget] = useState<Collection | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Collection | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const [cols, fols] = await Promise.all([collectionsApi.list(), foldersApi.list()]);
      setCollections(cols);
      setFolders(fols);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al cargar colecciones");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadData(); }, []);

  const filtered = collections.filter((c) => {
    const matchSearch = c.name.toLowerCase().includes(search.toLowerCase());
    const matchFolder = !folderFilter || String(c.folder) === folderFilter;
    return matchSearch && matchFolder;
  });

  function getFolderName(col: Collection): string {
    if (col.folder_detail?.name) return col.folder_detail.name;
    return folders.find((f) => f.id === col.folder)?.name ?? "—";
  }

  async function handleCreate(data: Record<string, unknown>) {
    try {
      await collectionsApi.create({
        name: String(data.name),
        folder: Number(data.folder),
        status: String(data.status) as "active" | "inactive",
      });
      addToast("Colección creada", "success");
      loadData();
    } catch (e) {
      addToast(e instanceof Error ? e.message : "Error al crear", "error");
      throw e;
    }
  }

  async function handleEdit(data: Record<string, unknown>) {
    if (!editTarget) return;
    try {
      await collectionsApi.update(editTarget.id, {
        name: String(data.name),
        folder: Number(data.folder),
        status: String(data.status) as "active" | "inactive",
      });
      addToast("Colección actualizada", "success");
      setEditTarget(null);
      loadData();
    } catch (e) {
      addToast(e instanceof Error ? e.message : "Error al actualizar", "error");
      throw e;
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await collectionsApi.delete(deleteTarget.id);
      addToast("Colección eliminada", "success");
      setDeleteTarget(null);
      loadData();
    } catch (e) {
      addToast(e instanceof Error ? e.message : "Error al eliminar", "error");
    } finally {
      setDeleting(false);
    }
  }

  const folderOptions = folders.map((f) => ({ value: String(f.id), label: f.name }));

  const createFields: FormField[] = [
    { key: "name",   label: "Nombre",  type: "text",   required: true, maxLength: 120 },
    { key: "folder", label: "Carpeta", type: "select", required: true, options: folderOptions },
    { key: "status", label: "Estado",  type: "select",
      options: [{ value: "active", label: "Activo" }, { value: "inactive", label: "Inactivo" }] },
  ];

  const editFields: FormField[] = [
    { key: "name",   label: "Nombre",  type: "text",   required: true, maxLength: 120 },
    { key: "folder", label: "Carpeta", type: "select", required: true, options: folderOptions },
    { key: "status", label: "Estado",  type: "select",
      options: [{ value: "active", label: "Activo" }, { value: "inactive", label: "Inactivo" }] },
  ];

  const columns: Column<Collection>[] = [
    { key: "name",   label: "Nombre",  render: (r) => <span style={{ fontWeight: 600 }}>{r.name}</span> },
    { key: "folder", label: "Carpeta", render: (r) => <span style={{ color: COLORS.textMuted }}>{getFolderName(r)}</span> },
    { key: "status", label: "Estado",  render: (r) => <StatusPill status={r.status} /> },
    { key: "created_at", label: "Creada", render: (r) => <span style={{ color: COLORS.textMuted }}>{formatDate(r.created_at)}</span> },
    {
      key: "actions", label: "Acciones", align: "right",
      render: (row) => (
        <div style={{ display: "flex", gap: "0.375rem", justifyContent: "flex-end" }}>
          <button title="Ver productos"
            style={{ ...BTN_STYLE, color: COLORS.infoText }}
            onClick={() => router.push(`/products?collection_id=${row.id}`)}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = COLORS.infoSoft)}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}
          ><Eye size={15} /></button>
          <button title="Editar"
            style={{ ...BTN_STYLE, color: COLORS.textSub }}
            onClick={() => setEditTarget(row)}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = COLORS.limeSoft)}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}
          ><Pencil size={15} /></button>
          <button title="Eliminar"
            style={{ ...BTN_STYLE, color: COLORS.errorText }}
            onClick={() => setDeleteTarget(row)}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = COLORS.errorSoft)}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}
          ><Trash2 size={15} /></button>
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
            Nueva Colección
          </Button>
        }
      />
      <main style={{ padding: "1.75rem" }}>
        {/* Filters */}
        <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1rem", flexWrap: "wrap" }}>
          <div style={{ maxWidth: "22rem", flex: "1 1 12rem" }}>
            <Input
              placeholder="Buscar colección..."
              value={search}
              onValueChange={setSearch}
              size="sm"
              isClearable
              onClear={() => setSearch("")}
            />
          </div>
          <select
            value={folderFilter}
            onChange={(e) => setFolderFilter(e.target.value)}
            style={{
              height: "2rem",
              padding: "0 0.75rem",
              borderRadius: "0.5rem",
              border: `1px solid ${COLORS.borderLight}`,
              background: COLORS.white,
              color: COLORS.dark,
              fontSize: "0.875rem",
              cursor: "pointer",
            }}
          >
            <option value="">Todas las carpetas</option>
            {folders.map((f) => (
              <option key={f.id} value={String(f.id)}>{f.name}</option>
            ))}
          </select>
        </div>

        <div style={{ background: COLORS.white, border: `1px solid ${COLORS.borderLight}`, borderRadius: "1rem", overflow: "hidden" }}>
          <DataTable
            columns={columns}
            data={filtered}
            rowKey={(r) => r.id}
            loading={loading}
            error={error}
            onRetry={loadData}
            emptyTitle="Sin colecciones"
            emptyDescription="Crea la primera colección para agrupar productos."
            emptyActionLabel="Crear colección"
            onEmptyAction={() => setShowCreate(true)}
          />
        </div>
      </main>

      <EntityFormModal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        onSubmit={handleCreate}
        title="Nueva Colección"
        fields={createFields}
      />

      <EntityFormModal
        isOpen={!!editTarget}
        onClose={() => setEditTarget(null)}
        onSubmit={handleEdit}
        title="Editar Colección"
        fields={editFields}
        initialValues={editTarget ? { ...(editTarget as unknown as Record<string, unknown>), folder: String(editTarget.folder) } : {}}
      />

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Eliminar colección"
        description={`¿Eliminar "${deleteTarget?.name}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        loading={deleting}
        variant="danger"
      />
    </>
  );
}

export default function CollectionsPage() {
  return <Suspense><CollectionsInner /></Suspense>;
}
