"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderOpen,
  Layers,
  Package,
  Warehouse,
  Activity,
} from "lucide-react";
import { COLORS } from "@/lib/colors";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/folders", label: "Carpetas", icon: FolderOpen },
  { href: "/collections", label: "Colecciones", icon: Layers },
  { href: "/products", label: "Productos", icon: Package },
  { href: "/materials", label: "Materiales", icon: Warehouse },
  { href: "/tasks", label: "Tareas", icon: Activity },
];

export function SideNav() {
  const pathname = usePathname();

  return (
    <aside
      style={{
        width: 240,
        minHeight: "100vh",
        background: COLORS.white,
        borderRight: `1px solid ${COLORS.borderLight}`,
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
        position: "sticky",
        top: 0,
        height: "100vh",
        overflowY: "auto",
      }}
    >
      {/* Logo */}
      <div
        style={{
          padding: "1.25rem 1.25rem 0.75rem",
          borderBottom: `1px solid ${COLORS.borderLight}`,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.625rem",
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: "0.5rem",
              background: "transparent",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              overflow: "hidden",
            }}
          >
            <img
              src="/Maaji-logo.svg"
              alt="Maaji Logo"
              style={{ width: "100%", height: "100%", objectFit: "contain" }}
            />
          </div>
          <div>
            <p
              style={{
                fontWeight: 700,
                fontSize: "0.9375rem",
                color: COLORS.dark,
                margin: 0,
                lineHeight: 1.2,
              }}
            >
              Maaji Manager
            </p>
            <p
              style={{
                fontSize: "0.6875rem",
                color: COLORS.textMuted,
                margin: 0,
                lineHeight: 1.2,
              }}
            >
              Panel de gestión
            </p>
          </div>
        </div>
      </div>

      {/* Nav items */}
      <nav style={{ padding: "0.75rem 0.75rem", flex: 1 }}>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.25rem" }}>
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const isActive =
              href === "/" ? pathname === "/" : pathname.startsWith(href);

            return (
              <li key={href}>
                <Link
                  href={href}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.625rem",
                    padding: "0.5rem 0.75rem",
                    borderRadius: "0.625rem",
                    textDecoration: "none",
                    fontWeight: isActive ? 600 : 500,
                    fontSize: "0.875rem",
                    color: isActive ? COLORS.dark : COLORS.textSub,
                    background: isActive ? COLORS.lime : "transparent",
                    transition: "all 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive)
                      (e.currentTarget as HTMLElement).style.background =
                        COLORS.limeSoft;
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive)
                      (e.currentTarget as HTMLElement).style.background =
                        "transparent";
                  }}
                >
                  <Icon
                    size={16}
                    style={{ flexShrink: 0, opacity: isActive ? 1 : 0.7 }}
                  />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer hint */}
      <div
        style={{
          padding: "0.75rem 1rem",
          borderTop: `1px solid ${COLORS.borderLight}`,
          fontSize: "0.6875rem",
          color: COLORS.textMuted,
          lineHeight: 1.4,
        }}
      >
        <p style={{ margin: 0 }}>API: {process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"}</p>
      </div>
    </aside>
  );
}
