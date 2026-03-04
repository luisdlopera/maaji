"use client";

import { SideNav } from "./SideNav";
import { COLORS } from "@/lib/colors";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        background: COLORS.white,
        fontFamily: "var(--font-inter), system-ui, sans-serif",
      }}
    >
      <SideNav />
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
          minHeight: "100vh",
        }}
      >
        {children}
      </div>
    </div>
  );
}
