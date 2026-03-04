"use client";

import { COLORS } from "@/lib/colors";

interface LoadingStateProps {
  rows?: number;
  cols?: number;
}

function Skeleton({ width, height }: { width?: string; height?: string }) {
  return (
    <div
      style={{
        width: width ?? "100%",
        height: height ?? "1rem",
        borderRadius: "0.375rem",
        background: `linear-gradient(90deg, ${COLORS.limeSoft} 25%, #f0f0f0 50%, ${COLORS.limeSoft} 75%)`,
        backgroundSize: "200% 100%",
        animation: "shimmer 1.4s infinite",
      }}
    />
  );
}

export function LoadingState({ rows = 5, cols = 4 }: LoadingStateProps) {
  return (
    <div style={{ padding: "1rem 0" }}>
      <style>{`
        @keyframes shimmer {
          0%   { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
      {/* Header row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gap: "1rem",
          marginBottom: "1rem",
          padding: "0.75rem 1rem",
          borderBottom: `2px solid ${COLORS.borderLight}`,
        }}
      >
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} width="60%" height="0.75rem" />
        ))}
      </div>
      {/* Data rows */}
      {Array.from({ length: rows }).map((_, r) => (
        <div
          key={r}
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            gap: "1rem",
            padding: "0.875rem 1rem",
            borderBottom: `1px solid ${COLORS.borderLight}`,
          }}
        >
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} width={c === 0 ? "80%" : "65%"} />
          ))}
        </div>
      ))}
    </div>
  );
}
