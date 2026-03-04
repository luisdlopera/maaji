"use client";

import { COLORS } from "@/lib/colors";

export type StatusVariant =
  | "active"
  | "inactive"
  | "draft"
  | "available"
  | "unavailable"
  | "pending"
  | "started"
  | "success"
  | "failure"
  | "revoked"
  | string;

const variants: Record<string, { bg: string; text: string; dot: string }> = {
  active:      { bg: COLORS.successSoft,  text: COLORS.successText,  dot: "#22c55e" },
  available:   { bg: COLORS.successSoft,  text: COLORS.successText,  dot: "#22c55e" },
  success:     { bg: COLORS.successSoft,  text: COLORS.successText,  dot: "#22c55e" },
  inactive:    { bg: "#f4f4f5",           text: "#52525b",           dot: "#a1a1aa" },
  unavailable: { bg: "#f4f4f5",           text: "#52525b",           dot: "#a1a1aa" },
  revoked:     { bg: "#f4f4f5",           text: "#52525b",           dot: "#a1a1aa" },
  draft:       { bg: COLORS.infoSoft,     text: COLORS.infoText,     dot: "#60a5fa" },
  pending:     { bg: COLORS.infoSoft,     text: COLORS.infoText,     dot: "#60a5fa" },
  started:     { bg: COLORS.warningSoft,  text: COLORS.warningText,  dot: "#facc15" },
  failure:     { bg: COLORS.errorSoft,    text: COLORS.errorText,    dot: "#ef4444" },
};

const fallback = { bg: "#f0fc91", text: "#1d1d1b", dot: "#a8c41e" };

interface StatusPillProps {
  status: StatusVariant;
  label?: string;
}

export function StatusPill({ status, label }: StatusPillProps) {
  const normalized = (status ?? "").toLowerCase();
  const style = variants[normalized] ?? fallback;
  const text = label ?? (status.charAt(0).toUpperCase() + status.slice(1));

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.35rem",
        padding: "0.2rem 0.65rem",
        borderRadius: "999px",
        background: style.bg,
        color: style.text,
        fontSize: "0.75rem",
        fontWeight: 600,
        whiteSpace: "nowrap",
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: "50%",
          background: style.dot,
          flexShrink: 0,
        }}
      />
      {text}
    </span>
  );
}
