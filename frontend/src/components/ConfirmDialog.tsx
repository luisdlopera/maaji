"use client";

import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
} from "@heroui/react";
import { AlertTriangle } from "lucide-react";
import { COLORS } from "@/lib/colors";

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title?: string;
  description?: string;
  confirmLabel?: string;
  loading?: boolean;
  variant?: "danger" | "warning";
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = "¿Confirmar acción?",
  description = "Esta acción no se puede deshacer.",
  confirmLabel = "Confirmar",
  loading = false,
  variant = "danger",
}: ConfirmDialogProps) {
  const isDanger = variant === "danger";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      classNames={{
        base: "rounded-2xl",
        header: "pb-0",
      }}
    >
      <ModalContent>
        <ModalHeader>
          <div style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                background: isDanger ? COLORS.errorSoft : COLORS.warningSoft,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: isDanger ? COLORS.errorText : COLORS.warningText,
                flexShrink: 0,
              }}
            >
              <AlertTriangle size={18} />
            </div>
            <span style={{ fontSize: "1rem", fontWeight: 600, color: COLORS.dark }}>
              {title}
            </span>
          </div>
        </ModalHeader>
        <ModalBody>
          <p style={{ fontSize: "0.875rem", color: COLORS.textSub }}>
            {description}
          </p>
        </ModalBody>
        <ModalFooter>
          <Button
            variant="flat"
            onPress={onClose}
            isDisabled={loading}
            style={{ borderRadius: "0.625rem" }}
          >
            Cancelar
          </Button>
          <Button
            onPress={onConfirm}
            isLoading={loading}
            style={{
              background: isDanger ? "#ef4444" : COLORS.lime,
              color: isDanger ? "#fff" : COLORS.dark,
              fontWeight: 600,
              borderRadius: "0.625rem",
            }}
          >
            {confirmLabel}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
