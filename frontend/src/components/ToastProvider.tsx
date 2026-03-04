"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useState,
} from "react";
import { X } from "lucide-react";
import { COLORS } from "@/lib/colors";

export type ToastType = "success" | "error" | "warning" | "info";

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastCtx {
  addToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastCtx>({ addToast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

const typeStyles: Record<ToastType, { bg: string; text: string; border: string }> = {
  success: { bg: COLORS.successSoft, text: COLORS.successText, border: "#86efac" },
  error:   { bg: COLORS.errorSoft,   text: COLORS.errorText,   border: "#fca5a5" },
  warning: { bg: COLORS.warningSoft, text: COLORS.warningText, border: "#fde047" },
  info:    { bg: COLORS.infoSoft,    text: COLORS.infoText,    border: "#93c5fd" },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((message: string, type: ToastType = "info") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const remove = (id: string) =>
    setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div
        style={{
          position: "fixed",
          bottom: "1.5rem",
          right: "1.5rem",
          zIndex: 9999,
          display: "flex",
          flexDirection: "column",
          gap: "0.5rem",
          pointerEvents: "none",
        }}
      >
        {toasts.map((t) => {
          const s = typeStyles[t.type];
          return (
            <div
              key={t.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                padding: "0.75rem 1rem",
                borderRadius: "0.75rem",
                background: s.bg,
                color: s.text,
                border: `1px solid ${s.border}`,
                boxShadow: "0 4px 16px rgba(0,0,0,0.1)",
                minWidth: "260px",
                maxWidth: "380px",
                fontSize: "0.875rem",
                fontWeight: 500,
                pointerEvents: "all",
                animation: "slideIn 0.2s ease-out",
              }}
            >
              <span style={{ flex: 1 }}>{t.message}</span>
              <button
                onClick={() => remove(t.id)}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: s.text,
                  padding: "2px",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to   { transform: translateX(0);   opacity: 1; }
        }
      `}</style>
    </ToastContext.Provider>
  );
}
