"use client";

import { usePathname } from "next/navigation";
import { COLORS } from "@/lib/colors";

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  "/":           { title: "Dashboard",   subtitle: "Vista general del sistema" },
  "/folders":    { title: "Carpetas",    subtitle: "Gestión de carpetas de alto nivel" },
  "/collections":{ title: "Colecciones", subtitle: "Organización de productos" },
  "/products":   { title: "Productos",   subtitle: "Catálogo y costos de producción" },
  "/materials":  { title: "Materiales",  subtitle: "Insumos y precios unitarios" },
  "/tasks":      { title: "Tareas",      subtitle: "Monitoreo de procesos asíncronos" },
};

interface TopBarProps {
  actions?: React.ReactNode;
}

export function TopBar({ actions }: TopBarProps) {
  const pathname = usePathname();

  // Match exact or prefix (e.g., /products/123)
  const key =
    Object.keys(PAGE_TITLES)
      .filter((k) => (k === "/" ? pathname === "/" : pathname.startsWith(k)))
      .sort((a, b) => b.length - a.length)[0] ?? "/";

  const { title, subtitle } = PAGE_TITLES[key] ?? PAGE_TITLES["/"];

  return (
    <header
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "1rem 1.75rem",
        borderBottom: `1px solid ${COLORS.borderLight}`,
        background: COLORS.white,
        position: "sticky",
        top: 0,
        zIndex: 10,
      }}
    >
      <div>
        <h1
          style={{
            margin: 0,
            fontSize: "1.125rem",
            fontWeight: 700,
            color: COLORS.dark,
            lineHeight: 1.3,
          }}
        >
          {title}
        </h1>
        <p
          style={{
            margin: 0,
            fontSize: "0.8rem",
            color: COLORS.textMuted,
            lineHeight: 1.3,
          }}
        >
          {subtitle}
        </p>
      </div>
      {actions && <div>{actions}</div>}
    </header>
  );
}
