"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button, Chip, Divider } from "@heroui/react";
import { ArrowLeft, Plus, X, RefreshCw, Save, Package2 } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { StatusPill } from "@/components/StatusPill";
import { LoadingState } from "@/components/LoadingState";
import { ErrorState } from "@/components/ErrorState";
import { useToast } from "@/components/ToastProvider";
import { productsApi, materialsApi } from "@/lib/api";
import { COLORS } from "@/lib/colors";
import { formatCOP, formatDate } from "@/lib/format";
import type { Product } from "@/types/product";
import type { Material } from "@/types/material";

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { addToast } = useToast();
  const productId = Number(params.id);

  const [product, setProduct] = useState<Product | null>(null);
  const [allMaterials, setAllMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [recalculating, setRecalculating] = useState(false);
  const [selectedMaterialIds, setSelectedMaterialIds] = useState<number[]>([]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [productData, materialsData] = await Promise.all([
        productsApi.get(productId),
        materialsApi.list(),
      ]);
      setProduct(productData);
      setAllMaterials(materialsData);
      setSelectedMaterialIds(productData.materials ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al cargar el producto."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (productId) loadData();
  }, [productId]);

  const handleRecalculate = async () => {
    try {
      setRecalculating(true);
      await productsApi.recalculate(productId);
      addToast("Recálculo disparado correctamente.", "success");
      await loadData();
    } catch (err) {
      addToast(
        "El backend recalcula automáticamente al modificar materiales.",
        "info"
      );
    } finally {
      setRecalculating(false);
    }
  };

  const handleSaveMaterials = async () => {
    try {
      setSaving(true);
      await productsApi.setMaterials(productId, selectedMaterialIds);
      addToast("Materiales guardados correctamente.", "success");
      await loadData();
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Error al guardar los materiales.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const addMaterial = (id: number) => {
    setSelectedMaterialIds((prev) => [...prev, id]);
  };

  const removeMaterial = (id: number) => {
    setSelectedMaterialIds((prev) => prev.filter((m) => m !== id));
  };

  const assignedMaterials = allMaterials.filter((m) =>
    selectedMaterialIds.includes(m.id)
  );
  const availableToAdd = allMaterials.filter(
    (m) => !selectedMaterialIds.includes(m.id)
  );

  if (loading && !product) {
    return (
      <div style={{ minHeight: "100vh", background: "#fafafa" }}>
        <TopBar />
        <main style={{ padding: "1.75rem" }}>
          <LoadingState rows={6} cols={4} />
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ minHeight: "100vh", background: "#fafafa" }}>
        <TopBar />
        <main style={{ padding: "1.75rem" }}>
          <ErrorState message={error} onRetry={loadData} />
        </main>
      </div>
    );
  }

  if (!product) return null;

  return (
    <div style={{ minHeight: "100vh", background: "#fafafa" }}>
      <TopBar
        actions={
          <Button
            variant="flat"
            size="sm"
            onPress={() => router.back()}
            startContent={<ArrowLeft size={15} />}
            style={{ borderRadius: "0.625rem" }}
          >
            Volver
          </Button>
        }
      />

      <main style={{ padding: "1.75rem", maxWidth: "1100px", margin: "0 auto" }}>
        {/* ── Product header ─────────────────────────────────── */}
        <div
          style={{
            background: COLORS.white,
            borderRadius: "1rem",
            border: `1px solid ${COLORS.borderLight}`,
            padding: "1.75rem",
            marginBottom: "1.5rem",
          }}
        >
          {/* Code + Name */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem", flexWrap: "wrap" }}>
            <span
              style={{
                fontFamily: "monospace",
                fontSize: "0.8rem",
                background: COLORS.limeSoft,
                color: COLORS.textSub,
                padding: "0.2rem 0.65rem",
                borderRadius: "0.5rem",
                border: `1px solid ${COLORS.limeMid}`,
                fontWeight: 600,
              }}
            >
              {product.code}
            </span>
          </div>

          <h1
            style={{
              margin: "0 0 0.375rem",
              fontSize: "1.5rem",
              fontWeight: 800,
              color: COLORS.dark,
              lineHeight: 1.25,
            }}
          >
            {product.name}
          </h1>

          {product.description && (
            <p
              style={{
                margin: "0 0 1.25rem",
                fontSize: "0.9rem",
                color: COLORS.textMuted,
                lineHeight: 1.5,
              }}
            >
              {product.description}
            </p>
          )}

          {/* Info grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: "1rem",
              marginBottom: "1.5rem",
            }}
          >
            <InfoCard label="Tipo" value={product.type.charAt(0).toUpperCase() + product.type.slice(1)} />
            <InfoCard
              label="Estado"
              value={<StatusPill status={product.status} />}
            />
            <InfoCard label="Stock" value={`${product.stock} unidades`} />
            <InfoCard
              label="Colección"
              value={product.collection_detail?.name ?? String(product.collection)}
            />
            <InfoCard label="Actualizado" value={formatDate(product.updated_at)} />
          </div>

          {/* Production cost */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "1rem",
              padding: "1.25rem",
              background: COLORS.limeSoft,
              border: `1px solid ${COLORS.limeMid}`,
              borderRadius: "0.875rem",
            }}
          >
            <div>
              <p
                style={{
                  margin: 0,
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  color: COLORS.textSub,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  marginBottom: "0.25rem",
                }}
              >
                Costo de producción
              </p>
              <span
                style={{
                  fontSize: "1.5rem",
                  fontWeight: 800,
                  color: COLORS.dark,
                  background: COLORS.lime,
                  padding: "0.15rem 0.75rem",
                  borderRadius: "0.625rem",
                  display: "inline-block",
                }}
              >
                {formatCOP(product.production_cost)}
              </span>
              <p
                style={{
                  margin: "0.5rem 0 0",
                  fontSize: "0.75rem",
                  color: COLORS.textMuted,
                }}
              >
                Este valor es calculado automáticamente por el backend al asignar o modificar materiales.
              </p>
            </div>
            <Button
              size="sm"
              onPress={handleRecalculate}
              isLoading={recalculating}
              startContent={!recalculating ? <RefreshCw size={14} /> : undefined}
              style={{
                background: COLORS.white,
                color: COLORS.dark,
                border: `1px solid ${COLORS.borderLight}`,
                borderRadius: "0.625rem",
                fontWeight: 600,
                flexShrink: 0,
              }}
            >
              Recalcular
            </Button>
          </div>
        </div>

        {/* ── Materials section ───────────────────────────────── */}
        <div
          style={{
            background: COLORS.white,
            borderRadius: "1rem",
            border: `1px solid ${COLORS.borderLight}`,
            padding: "1.75rem",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.625rem",
              marginBottom: "1.25rem",
            }}
          >
            <Package2 size={20} color={COLORS.dark} />
            <h2
              style={{
                margin: 0,
                fontSize: "1.1rem",
                fontWeight: 700,
                color: COLORS.dark,
              }}
            >
              Materiales asociados
            </h2>
            <Chip size="sm" variant="flat" style={{ background: COLORS.limeSoft, color: COLORS.dark }}>
              {selectedMaterialIds.length}
            </Chip>
          </div>

          <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap" }}>
            {/* Left panel: assigned materials */}
            <div style={{ flex: "3 1 340px", minWidth: 0 }}>
              <p
                style={{
                  margin: "0 0 0.75rem",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  color: COLORS.textSub,
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                }}
              >
                Asignados ({assignedMaterials.length})
              </p>

              {assignedMaterials.length === 0 ? (
                <div
                  style={{
                    padding: "2rem",
                    textAlign: "center",
                    border: `1px dashed ${COLORS.borderLight}`,
                    borderRadius: "0.75rem",
                    color: COLORS.textMuted,
                    fontSize: "0.875rem",
                  }}
                >
                  No hay materiales asignados. Agrega algunos desde el panel derecho.
                </div>
              ) : (
                <div
                  style={{
                    border: `1px solid ${COLORS.borderLight}`,
                    borderRadius: "0.75rem",
                    overflow: "hidden",
                  }}
                >
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      fontSize: "0.875rem",
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          background: COLORS.limeSoft,
                          borderBottom: `1px solid ${COLORS.borderLight}`,
                        }}
                      >
                        <th style={thStyle}>Nombre</th>
                        <th style={{ ...thStyle, textAlign: "right" }}>Valor unit.</th>
                        <th style={{ ...thStyle, textAlign: "right" }}>Cantidad</th>
                        <th style={{ ...thStyle, textAlign: "center" }}>Disponible</th>
                        <th style={{ ...thStyle, textAlign: "center", width: "48px" }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignedMaterials.map((m, i) => (
                        <tr
                          key={m.id}
                          style={{
                            borderBottom:
                              i < assignedMaterials.length - 1
                                ? `1px solid ${COLORS.borderLight}`
                                : "none",
                          }}
                        >
                          <td style={tdStyle}>{m.name}</td>
                          <td style={{ ...tdStyle, textAlign: "right", fontWeight: 600 }}>
                            {formatCOP(m.unit_value)}
                          </td>
                          <td style={{ ...tdStyle, textAlign: "right" }}>
                            {m.quantity}
                          </td>
                          <td style={{ ...tdStyle, textAlign: "center" }}>
                            <StatusPill
                              status={m.available ? "available" : "unavailable"}
                              label={m.available ? "Sí" : "No"}
                            />
                          </td>
                          <td style={{ ...tdStyle, textAlign: "center" }}>
                            <button
                              onClick={() => removeMaterial(m.id)}
                              title="Quitar material"
                              style={{
                                padding: "0.25rem",
                                borderRadius: "0.4rem",
                                border: "none",
                                background: "transparent",
                                cursor: "pointer",
                                color: COLORS.errorText,
                                display: "inline-flex",
                                alignItems: "center",
                              }}
                              onMouseEnter={(e) =>
                                ((e.currentTarget as HTMLButtonElement).style.background =
                                  COLORS.errorSoft)
                              }
                              onMouseLeave={(e) =>
                                ((e.currentTarget as HTMLButtonElement).style.background =
                                  "transparent")
                              }
                            >
                              <X size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <Divider orientation="vertical" style={{ height: "auto", alignSelf: "stretch" }} />

            {/* Right panel: add materials */}
            <div style={{ flex: "2 1 220px", minWidth: 0 }}>
              <p
                style={{
                  margin: "0 0 0.75rem",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  color: COLORS.textSub,
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                }}
              >
                Agregar material
              </p>

              {availableToAdd.length === 0 ? (
                <div
                  style={{
                    padding: "1.5rem",
                    textAlign: "center",
                    border: `1px dashed ${COLORS.borderLight}`,
                    borderRadius: "0.75rem",
                    color: COLORS.textMuted,
                    fontSize: "0.875rem",
                  }}
                >
                  Todos los materiales ya están asignados.
                </div>
              ) : (
                <div
                  style={{
                    border: `1px solid ${COLORS.borderLight}`,
                    borderRadius: "0.75rem",
                    overflow: "hidden",
                    maxHeight: "360px",
                    overflowY: "auto",
                  }}
                >
                  {availableToAdd.map((m, i) => (
                    <button
                      key={m.id}
                      onClick={() => addMaterial(m.id)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        width: "100%",
                        padding: "0.625rem 0.875rem",
                        background: "transparent",
                        border: "none",
                        borderBottom:
                          i < availableToAdd.length - 1
                            ? `1px solid ${COLORS.borderLight}`
                            : "none",
                        cursor: "pointer",
                        textAlign: "left",
                        gap: "0.5rem",
                        transition: "background 0.12s",
                      }}
                      onMouseEnter={(e) =>
                        ((e.currentTarget as HTMLButtonElement).style.background =
                          COLORS.limeSoft)
                      }
                      onMouseLeave={(e) =>
                        ((e.currentTarget as HTMLButtonElement).style.background =
                          "transparent")
                      }
                    >
                      <span
                        style={{
                          fontSize: "0.875rem",
                          fontWeight: 500,
                          color: COLORS.dark,
                          flexShrink: 1,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {m.name}
                      </span>
                      <span
                        style={{
                          fontSize: "0.8rem",
                          fontWeight: 700,
                          color: COLORS.textSub,
                          flexShrink: 0,
                        }}
                      >
                        {formatCOP(m.unit_value)}
                      </span>
                      <Plus
                        size={14}
                        style={{ flexShrink: 0, color: COLORS.textMuted }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Save button */}
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginTop: "1.5rem",
              paddingTop: "1.25rem",
              borderTop: `1px solid ${COLORS.borderLight}`,
            }}
          >
            <Button
              onPress={handleSaveMaterials}
              isLoading={saving}
              startContent={!saving ? <Save size={15} /> : undefined}
              style={{
                background: COLORS.lime,
                color: COLORS.dark,
                fontWeight: 700,
                borderRadius: "0.75rem",
                padding: "0 1.5rem",
              }}
            >
              Guardar materiales
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}

// ── Small helpers ─────────────────────────────────────────────────────────────

function InfoCard({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div
      style={{
        background: "#fafafa",
        border: `1px solid ${COLORS.borderLight}`,
        borderRadius: "0.75rem",
        padding: "0.875rem 1rem",
      }}
    >
      <p
        style={{
          margin: "0 0 0.25rem",
          fontSize: "0.7rem",
          fontWeight: 600,
          color: COLORS.textMuted,
          textTransform: "uppercase",
          letterSpacing: "0.04em",
        }}
      >
        {label}
      </p>
      <div
        style={{
          fontSize: "0.9rem",
          fontWeight: 500,
          color: COLORS.dark,
        }}
      >
        {value}
      </div>
    </div>
  );
}

const thStyle: React.CSSProperties = {
  padding: "0.625rem 0.875rem",
  textAlign: "left",
  fontSize: "0.7rem",
  fontWeight: 600,
  color: COLORS.textSub,
  textTransform: "uppercase",
  letterSpacing: "0.04em",
  whiteSpace: "nowrap",
};

const tdStyle: React.CSSProperties = {
  padding: "0.625rem 0.875rem",
  fontSize: "0.875rem",
  color: COLORS.dark,
  verticalAlign: "middle",
};
