"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@heroui/react";
import {
  FolderOpen,
  Layers,
  Package,
  Warehouse,
  Activity,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { foldersApi, collectionsApi, productsApi, materialsApi } from "@/lib/api";
import { COLORS } from "@/lib/colors";
import { ENV } from "@/lib/env";

interface Stats {
  folders: number;
  collections: number;
  products: number;
  materials: number;
}

function StatCard({
  label,
  value,
  icon,
  href,
  accent,
}: {
  label: string;
  value: number | "—";
  icon: React.ReactNode;
  href: string;
  accent?: boolean;
}) {
  return (
    <Link href={href} style={{ textDecoration: "none" }}>
      <div
        style={{
          background: accent ? COLORS.lime : COLORS.white,
          border: `1px solid ${accent ? COLORS.limeHover : COLORS.borderLight}`,
          borderRadius: "1rem",
          padding: "1.25rem 1.5rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          cursor: "pointer",
          transition: "box-shadow 0.15s, transform 0.15s",
          boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLElement).style.boxShadow =
            "0 4px 16px rgba(0,0,0,0.1)";
          (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)";
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLElement).style.boxShadow =
            "0 1px 4px rgba(0,0,0,0.04)";
          (e.currentTarget as HTMLElement).style.transform = "translateY(0)";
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
            }}
          >
            {label}
          </p>
          <p
            style={{
              margin: "0.25rem 0 0",
              fontSize: "2rem",
              fontWeight: 800,
              color: COLORS.dark,
              lineHeight: 1.1,
            }}
          >
            {value}
          </p>
        </div>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: "0.75rem",
            background: accent ? "rgba(0,0,0,0.08)" : COLORS.limeSoft,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: COLORS.dark,
            flexShrink: 0,
          }}
        >
          {icon}
        </div>
      </div>
    </Link>
  );
}

const QUICKLINKS = [
  { href: "/folders", label: "Ver carpetas", icon: FolderOpen },
  { href: "/collections", label: "Ver colecciones", icon: Layers },
  { href: "/products", label: "Ver productos", icon: Package },
  { href: "/materials", label: "Ver materiales", icon: Warehouse },
  { href: "/tasks", label: "Monitor de tareas", icon: Activity },
];

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>({ folders: 0, collections: 0, products: 0, materials: 0 });
  const [loading, setLoading] = useState(true);

  async function loadStats() {
    setLoading(true);
    const [folders, collections, products, materials] = await Promise.allSettled([
      foldersApi.list(),
      collectionsApi.list(),
      productsApi.list(),
      materialsApi.list(),
    ]);
    setStats({
      folders:     folders.status     === "fulfilled" ? folders.value.length     : 0,
      collections: collections.status === "fulfilled" ? collections.value.length : 0,
      products:    products.status    === "fulfilled" ? products.value.length    : 0,
      materials:   materials.status   === "fulfilled" ? materials.value.length   : 0,
    });
    setLoading(false);
  }

  useEffect(() => { loadStats(); }, []);

  const statCards = [
    { key: "folders",     label: "Carpetas",    value: stats.folders,     icon: <FolderOpen size={22} />, href: "/folders",    accent: true  },
    { key: "collections", label: "Colecciones", value: stats.collections, icon: <Layers    size={22} />, href: "/collections", accent: false },
    { key: "products",    label: "Productos",   value: stats.products,    icon: <Package   size={22} />, href: "/products",    accent: false },
    { key: "materials",   label: "Materiales",  value: stats.materials,   icon: <Warehouse size={22} />, href: "/materials",   accent: false },
  ];

  return (
    <>
      <TopBar
        actions={
          <Button
            size="sm"
            variant="flat"
            onPress={loadStats}
            isLoading={loading}
            style={{ borderRadius: "0.625rem" }}
            startContent={!loading ? <RefreshCw size={14} /> : undefined}
          >
            Actualizar
          </Button>
        }
      />
      <main style={{ padding: "1.75rem", display: "flex", flexDirection: "column", gap: "1.75rem" }}>
        {/* Hierarchy hint */}
        <div
          style={{
            background: COLORS.limeSoft,
            border: `1px solid ${COLORS.limeMid}`,
            borderRadius: "0.75rem",
            padding: "0.75rem 1rem",
            fontSize: "0.8125rem",
            color: COLORS.dark,
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            flexWrap: "wrap",
          }}
        >
          <span style={{ fontWeight: 600 }}>Jerarquía:</span>
          {["Carpeta", "Colección", "Producto", "Materiales"].map((s, i, arr) => (
            <span key={s} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span>{s}</span>
              {i < arr.length - 1 && <ArrowRight size={12} style={{ opacity: 0.5 }} />}
            </span>
          ))}
        </div>

        {/* Stats */}
        <section>
          <h2
            style={{
              margin: "0 0 0.875rem",
              fontSize: "0.875rem",
              fontWeight: 600,
              color: COLORS.textSub,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            Resumen del sistema
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
              gap: "1rem",
            }}
          >
            {statCards.map((c) => (
              <StatCard key={c.key} label={c.label} icon={c.icon} href={c.href} accent={c.accent} value={loading ? "—" : c.value} />
            ))}
          </div>
        </section>

        {/* Quick access */}
        <section>
          <h2
            style={{
              margin: "0 0 0.875rem",
              fontSize: "0.875rem",
              fontWeight: 600,
              color: COLORS.textSub,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            Acceso rápido
          </h2>
          <div style={{ display: "flex", gap: "0.625rem", flexWrap: "wrap" }}>
            {QUICKLINKS.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} style={{ textDecoration: "none" }}>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    padding: "0.5rem 1rem",
                    borderRadius: "0.625rem",
                    border: `1px solid ${COLORS.borderLight}`,
                    background: COLORS.white,
                    fontSize: "0.8125rem",
                    fontWeight: 500,
                    color: COLORS.dark,
                    cursor: "pointer",
                    transition: "background 0.15s, border-color 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.background = COLORS.lime;
                    (e.currentTarget as HTMLElement).style.borderColor = COLORS.limeHover;
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.background = COLORS.white;
                    (e.currentTarget as HTMLElement).style.borderColor = COLORS.borderLight;
                  }}
                >
                  <Icon size={14} />
                  {label}
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Tasks monitor */}
        <section>
          <h2
            style={{
              margin: "0 0 0.875rem",
              fontSize: "0.875rem",
              fontWeight: 600,
              color: COLORS.textSub,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            Monitor de tareas asíncronas
          </h2>
          <div
            style={{
              border: `1.5px dashed ${COLORS.limeMid}`,
              borderRadius: "1rem",
              padding: "2rem",
              textAlign: "center",
              background: COLORS.white,
            }}
          >
            <Activity size={32} style={{ color: COLORS.lime, margin: "0 auto 0.75rem" }} />
            <p style={{ fontWeight: 600, color: COLORS.dark, margin: "0 0 0.375rem" }}>
              Celery + Redis en tiempo real
            </p>
            <p
              style={{
                fontSize: "0.875rem",
                color: COLORS.textMuted,
                margin: "0 0 1.25rem",
                maxWidth: 400,
                marginInline: "auto",
              }}
            >
              Cuando editas el valor de un material, se dispara una tarea asíncrona que
              recalcula el costo de producción de todos los productos asociados.
            </p>
            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
              <Button
                as="a"
                href={ENV.flowerUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  background: COLORS.lime,
                  color: COLORS.dark,
                  fontWeight: 600,
                  borderRadius: "0.625rem",
                }}
              >
                Abrir Flower
              </Button>
              <Button
                as={Link}
                href="/tasks"
                variant="flat"
                style={{ borderRadius: "0.625rem" }}
              >
                Centro de tareas
              </Button>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
