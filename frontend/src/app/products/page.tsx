"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Input, Select, SelectItem } from "@heroui/react";
import { Plus, Eye, Pencil, Trash2 } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { DataTable, Column } from "@/components/DataTable";
import { EntityFormModal, FormField } from "@/components/EntityFormModal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { StatusPill } from "@/components/StatusPill";
import { useToast } from "@/components/ToastProvider";
import { productsApi, foldersApi, collectionsApi } from "@/lib/api";
import { COLORS } from "@/lib/colors";
import { formatCOP, formatDate } from "@/lib/format";
import type { Product } from "@/types/product";
import type { Folder } from "@/types/folder";
import type { Collection } from "@/types/collection";

function ProductsInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { addToast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [filteredCollections, setFilteredCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [folderFilter, setFolderFilter] = useState("");
  const [collectionFilter, setCollectionFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editTarget, setEditTarget] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [productsData, foldersData, collectionsData] = await Promise.all([
        productsApi.list(),
        foldersApi.list(),
        collectionsApi.list(),
      ]);
      setProducts(productsData);
      setFolders(foldersData);
      setCollections(collectionsData);
      setFilteredCollections(collectionsData);
    } catch (err) {
      setError("Error al cargar los productos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const initialCollectionId = searchParams.get("collection_id");
    if (initialCollectionId) {
      setCollectionFilter(initialCollectionId);
    }
  }, [searchParams]);

  useEffect(() => {
    if (folderFilter === "") {
      setFilteredCollections(collections);
    } else {
      setFilteredCollections(
        collections.filter((c) => String(c.folder) === folderFilter)
      );
    }
    setCollectionFilter("");
  }, [folderFilter, collections]);

  const displayedProducts = products.filter((p) => {
    const q = search.toLowerCase();
    const matchSearch =
      q === "" ||
      p.name.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q);
    const matchCollection =
      collectionFilter === "" || String(p.collection) === collectionFilter;
    const matchStatus = statusFilter === "" || p.status === statusFilter;
    const matchType = typeFilter === "" || p.type === typeFilter;
    return matchSearch && matchCollection && matchStatus && matchType;
  });

  const columns: Column<Product>[] = [
    {
      key: "code",
      label: "Código",
      render: (row) => (
        <span
          style={{
            fontFamily: "monospace",
            fontSize: "0.8rem",
            color: COLORS.textSub,
          }}
        >
          {row.code}
        </span>
      ),
    },
    {
      key: "name",
      label: "Nombre",
      render: (row) => (
        <span style={{ fontWeight: 600 }}>{row.name}</span>
      ),
    },
    {
      key: "type",
      label: "Tipo",
      render: (row) => (
        <span>
          {row.type.charAt(0).toUpperCase() + row.type.slice(1)}
        </span>
      ),
    },
    {
      key: "status",
      label: "Estado",
      render: (row) => <StatusPill status={row.status} />,
    },
    {
      key: "stock",
      label: "Stock",
      render: (row) => <span>{row.stock} u</span>,
    },
    {
      key: "production_cost",
      label: "Costo producción",
      render: (row) => (
        <span style={{ fontWeight: 700, color: COLORS.dark }}>
          {formatCOP(row.production_cost)}
        </span>
      ),
    },
    {
      key: "updated_at",
      label: "Actualizado",
      render: (row) => <span>{formatDate(row.updated_at)}</span>,
    },
    {
      key: "actions",
      label: "Acciones",
      render: (row) => (
        <div style={{ display: "flex", gap: "0.375rem" }}>
          <button
            title="Ver detalle"
            onClick={() => router.push(`/products/${row.id}`)}
            style={actionBtnStyle}
            onMouseEnter={(e) =>
              ((e.currentTarget as HTMLButtonElement).style.background = COLORS.limeSoft)
            }
            onMouseLeave={(e) =>
              ((e.currentTarget as HTMLButtonElement).style.background = "transparent")
            }
          >
            <Eye size={15} />
          </button>
          <button
            title="Editar producto"
            onClick={() => setEditTarget(row)}
            style={actionBtnStyle}
            onMouseEnter={(e) =>
              ((e.currentTarget as HTMLButtonElement).style.background = COLORS.limeSoft)
            }
            onMouseLeave={(e) =>
              ((e.currentTarget as HTMLButtonElement).style.background = "transparent")
            }
          >
            <Pencil size={15} />
          </button>
          <button
            title="Eliminar producto"
            onClick={() => setDeleteTarget(row)}
            style={{ ...actionBtnStyle, color: COLORS.errorText }}
            onMouseEnter={(e) =>
              ((e.currentTarget as HTMLButtonElement).style.background = COLORS.errorSoft)
            }
            onMouseLeave={(e) =>
              ((e.currentTarget as HTMLButtonElement).style.background = "transparent")
            }
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  const collectionOptions = collections.map((c) => ({
    value: String(c.id),
    label: c.name,
  }));

  const createFields: FormField[] = [
    {
      key: "name",
      label: "Nombre",
      type: "text",
      required: true,
      maxLength: 120,
    },
    {
      key: "description",
      label: "Descripción",
      type: "textarea",
      maxLength: 500,
    },
    {
      key: "type",
      label: "Tipo",
      type: "select",
      required: true,
      options: [
        { value: "standard", label: "Standard" },
        { value: "custom", label: "Custom" },
        { value: "premium", label: "Premium" },
      ],
    },
    {
      key: "status",
      label: "Estado",
      type: "select",
      required: true,
      options: [
        { value: "active", label: "Activo" },
        { value: "inactive", label: "Inactivo" },
        { value: "draft", label: "Borrador" },
      ],
    },
    {
      key: "collection",
      label: "Colección",
      type: "select",
      required: true,
      options: collectionOptions,
    },
  ];

  const editFields: FormField[] = createFields;

  const editInitialValues: Record<string, unknown> = editTarget
    ? {
        name: editTarget.name,
        description: editTarget.description ?? "",
        type: editTarget.type,
        status: editTarget.status,
        collection: String(editTarget.collection),
      }
    : {};

  const handleCreate = async (data: Record<string, unknown>) => {
    await productsApi.create({
      name: data.name as string,
      description: data.description as string | undefined,
      type: data.type as string,
      status: data.status as string,
      collection: Number(data.collection),
    });
    addToast("Producto creado", "success");
    await loadData();
  };

  const handleEdit = async (data: Record<string, unknown>) => {
    if (!editTarget) return;
    await productsApi.update(editTarget.id, {
      name: data.name as string,
      description: data.description as string | undefined,
      type: data.type as string,
      status: data.status as string,
      collection: Number(data.collection),
    });
    addToast("Producto actualizado", "success");
    setEditTarget(null);
    await loadData();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await productsApi.delete(deleteTarget.id);
      addToast("Producto eliminado", "success");
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      addToast("Error al eliminar el producto", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#fafafa" }}>
      <TopBar
        actions={
          <Button
            onPress={() => setShowCreate(true)}
            startContent={<Plus size={16} />}
            style={{
              background: COLORS.lime,
              color: COLORS.dark,
              fontWeight: 600,
              borderRadius: "0.75rem",
            }}
          >
            Nuevo Producto
          </Button>
        }
      />

      <main style={{ padding: "1.75rem" }}>
        {/* Search + Filters */}
        <div
          style={{
            display: "flex",
            gap: "0.75rem",
            marginBottom: "1.25rem",
            flexWrap: "wrap",
            alignItems: "flex-end",
          }}
        >
          <div style={{ flex: "1 1 14rem", maxWidth: "22rem" }}>
            <Input
              placeholder="Buscar por nombre o código..."
              value={search}
              onValueChange={setSearch}
              size="sm"
              classNames={{ inputWrapper: "rounded-xl" }}
            />
          </div>

          <div style={{ flex: "0 1 11rem" }}>
            <Select
              size="sm"
              label="Carpeta"
              selectedKeys={folderFilter ? [folderFilter] : []}
              onSelectionChange={(keys) => {
                const v = Array.from(keys)[0] as string ?? "";
                setFolderFilter(v);
              }}
              classNames={{ trigger: "rounded-xl" }}
            >
              {[
                <SelectItem key="">Todas las carpetas</SelectItem>,
                ...folders.map((f) => (
                  <SelectItem key={String(f.id)}>{f.name}</SelectItem>
                )),
              ]}
            </Select>
          </div>

          <div style={{ flex: "0 1 11rem" }}>
            <Select
              size="sm"
              label="Colección"
              selectedKeys={collectionFilter ? [collectionFilter] : []}
              onSelectionChange={(keys) => {
                const v = Array.from(keys)[0] as string ?? "";
                setCollectionFilter(v);
              }}
              classNames={{ trigger: "rounded-xl" }}
            >
              {[
                <SelectItem key="">Todas las colecciones</SelectItem>,
                ...filteredCollections.map((c) => (
                  <SelectItem key={String(c.id)}>{c.name}</SelectItem>
                )),
              ]}
            </Select>
          </div>

          <div style={{ flex: "0 1 10rem" }}>
            <Select
              size="sm"
              label="Estado"
              selectedKeys={statusFilter ? [statusFilter] : []}
              onSelectionChange={(keys) => {
                const v = Array.from(keys)[0] as string ?? "";
                setStatusFilter(v);
              }}
              classNames={{ trigger: "rounded-xl" }}
            >
              <SelectItem key="">Todos los estados</SelectItem>
              <SelectItem key="active">Activo</SelectItem>
              <SelectItem key="inactive">Inactivo</SelectItem>
              <SelectItem key="draft">Borrador</SelectItem>
            </Select>
          </div>

          <div style={{ flex: "0 1 10rem" }}>
            <Select
              size="sm"
              label="Tipo"
              selectedKeys={typeFilter ? [typeFilter] : []}
              onSelectionChange={(keys) => {
                const v = Array.from(keys)[0] as string ?? "";
                setTypeFilter(v);
              }}
              classNames={{ trigger: "rounded-xl" }}
            >
              <SelectItem key="">Todos los tipos</SelectItem>
              <SelectItem key="standard">Standard</SelectItem>
              <SelectItem key="custom">Custom</SelectItem>
              <SelectItem key="premium">Premium</SelectItem>
            </Select>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={displayedProducts}
          rowKey={(row) => row.id}
          loading={loading}
          error={error}
          onRetry={loadData}
          emptyTitle="Sin productos"
          emptyDescription="Crea el primer producto y asígnale materiales para calcular su costo."
          emptyActionLabel="Crear producto"
          onEmptyAction={() => setShowCreate(true)}
        />
      </main>

      <EntityFormModal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        onSubmit={handleCreate}
        title="Nuevo Producto"
        fields={createFields}
        submitLabel="Crear producto"
      />

      <EntityFormModal
        isOpen={!!editTarget}
        onClose={() => setEditTarget(null)}
        onSubmit={handleEdit}
        title="Editar Producto"
        fields={editFields}
        initialValues={editInitialValues}
        submitLabel="Guardar cambios"
      />

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Eliminar producto"
        description={`¿Estás seguro de que deseas eliminar "${deleteTarget?.name}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        loading={deleting}
        variant="danger"
      />
    </div>
  );
}

const actionBtnStyle: React.CSSProperties = {
  padding: "0.35rem",
  borderRadius: "0.5rem",
  border: "none",
  background: "transparent",
  cursor: "pointer",
  color: COLORS.textSub,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  transition: "background 0.15s",
};

export default function ProductsPage() {
  return (
    <Suspense>
      <ProductsInner />
    </Suspense>
  );
}
