"use client";

import { PackageOpen } from "lucide-react";
import { Button } from "@heroui/react";
import { COLORS } from "@/lib/colors";

interface EmptyStateProps {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export function EmptyState({
  title = "Sin resultados",
  description = "No hay elementos que mostrar.",
  actionLabel,
  onAction,
  icon,
}: EmptyStateProps) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "4rem 2rem",
        textAlign: "center",
        gap: "1rem",
      }}
    >
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: "50%",
          background: COLORS.limeSoft,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: COLORS.dark,
        }}
      >
        {icon ?? <PackageOpen size={28} />}
      </div>
      <div>
        <p
          style={{
            fontSize: "1rem",
            fontWeight: 600,
            color: COLORS.dark,
            margin: 0,
          }}
        >
          {title}
        </p>
        <p
          style={{
            fontSize: "0.875rem",
            color: COLORS.textMuted,
            margin: "0.25rem 0 0",
          }}
        >
          {description}
        </p>
      </div>
      {actionLabel && onAction && (
        <Button
          onPress={onAction}
          style={{
            background: COLORS.lime,
            color: COLORS.dark,
            fontWeight: 600,
            borderRadius: "0.625rem",
          }}
          size="sm"
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
