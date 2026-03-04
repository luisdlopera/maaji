"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@heroui/react";
import { COLORS } from "@/lib/colors";

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({
  message = "Ocurrió un error. Inténtalo de nuevo.",
  onRetry,
}: ErrorStateProps) {
  const isApiDown =
    message.toLowerCase().includes("fetch") ||
    message.toLowerCase().includes("failed") ||
    message.toLowerCase().includes("network");

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "3rem 2rem",
        textAlign: "center",
        gap: "1rem",
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: "50%",
          background: COLORS.errorSoft,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: COLORS.errorText,
        }}
      >
        <AlertTriangle size={24} />
      </div>
      <div>
        <p style={{ fontWeight: 600, color: COLORS.dark, margin: 0 }}>
          Algo salió mal
        </p>
        <p style={{ fontSize: "0.875rem", color: COLORS.textMuted, margin: "0.25rem 0 0" }}>
          {message}
        </p>
        {isApiDown && (
          <p
            style={{
              fontSize: "0.8rem",
              color: COLORS.infoText,
              margin: "0.75rem 0 0",
              padding: "0.5rem 0.75rem",
              background: COLORS.infoSoft,
              borderRadius: "0.5rem",
              maxWidth: 360,
            }}
          >
            El backend puede estar caído. Verifica que docker-compose está corriendo:{" "}
            <code style={{ fontFamily: "monospace" }}>docker compose up</code>
          </p>
        )}
      </div>
      {onRetry && (
        <Button
          onPress={onRetry}
          size="sm"
          style={{
            background: COLORS.lime,
            color: COLORS.dark,
            fontWeight: 600,
            borderRadius: "0.625rem",
          }}
        >
          Reintentar
        </Button>
      )}
    </div>
  );
}
