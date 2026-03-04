"use client";

import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Input,
  Select,
  SelectItem,
  Textarea,
  Switch,
} from "@heroui/react";
import { useState, useEffect } from "react";
import { COLORS } from "@/lib/colors";
import { AlertTriangle } from "lucide-react";

export interface FormField {
  key: string;
  label: string;
  type: "text" | "number" | "textarea" | "select" | "boolean";
  required?: boolean;
  maxLength?: number;
  min?: number;
  max?: number;
  placeholder?: string;
  options?: { value: string; label: string }[];
  warning?: string;
  readOnly?: boolean;
}

interface EntityFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Record<string, unknown>) => Promise<void>;
  title: string;
  fields: FormField[];
  initialValues?: Record<string, unknown>;
  submitLabel?: string;
  loading?: boolean;
}

export function EntityFormModal({
  isOpen,
  onClose,
  onSubmit,
  title,
  fields,
  initialValues = {},
  submitLabel = "Guardar",
  loading = false,
}: EntityFormModalProps) {
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const init: Record<string, unknown> = {};
      fields.forEach((f) => {
        init[f.key] =
          initialValues[f.key] !== undefined
            ? initialValues[f.key]
            : f.type === "boolean"
            ? false
            : f.type === "number"
            ? ""
            : "";
      });
      setValues(init);
      setErrors({});
    }
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  function validate(): boolean {
    const errs: Record<string, string> = {};
    fields.forEach((f) => {
      const v = values[f.key];
      if (f.required && (v === "" || v === null || v === undefined)) {
        errs[f.key] = "Este campo es requerido";
      }
      if (f.maxLength && typeof v === "string" && v.length > f.maxLength) {
        errs[f.key] = `Máximo ${f.maxLength} caracteres`;
      }
    });
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit() {
    if (!validate()) return;
    setSubmitting(true);
    try {
      await onSubmit(values);
      onClose();
    } catch {
      // errors are handled by the caller via toast
    } finally {
      setSubmitting(false);
    }
  }

  const isLoading = loading || submitting;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      classNames={{ base: "rounded-2xl" }}
    >
      <ModalContent>
        <ModalHeader>
          <span style={{ fontWeight: 700, color: COLORS.dark }}>{title}</span>
        </ModalHeader>
        <ModalBody style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {fields.map((field) => {
            const value = values[field.key];
            const error = errors[field.key];

            if (field.type === "boolean") {
              return (
                <div
                  key={field.key}
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
                >
                  <label style={{ fontSize: "0.875rem", fontWeight: 500, color: COLORS.dark }}>
                    {field.label}
                    {field.required && <span style={{ color: "#ef4444" }}> *</span>}
                  </label>
                  <Switch
                    isSelected={!!value}
                    onValueChange={(v) => setValues((p) => ({ ...p, [field.key]: v }))}
                    isDisabled={field.readOnly}
                  />
                </div>
              );
            }

            if (field.type === "select") {
              return (
                <div key={field.key}>
                  <Select
                    label={field.label}
                    isRequired={field.required}
                    selectedKeys={value ? [String(value)] : []}
                    onSelectionChange={(keys) => {
                      const selected = Array.from(keys)[0];
                      setValues((p) => ({ ...p, [field.key]: selected }));
                    }}
                    isDisabled={field.readOnly}
                    errorMessage={error}
                    isInvalid={!!error}
                    classNames={{ trigger: "rounded-xl" }}
                  >
                    {(field.options ?? []).map((opt) => (
                      <SelectItem key={opt.value}>{opt.label}</SelectItem>
                    ))}
                  </Select>
                  {field.warning && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "0.375rem",
                        marginTop: "0.375rem",
                        padding: "0.5rem 0.625rem",
                        background: COLORS.warningSoft,
                        borderRadius: "0.5rem",
                        fontSize: "0.75rem",
                        color: COLORS.warningText,
                      }}
                    >
                      <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                      {field.warning}
                    </div>
                  )}
                </div>
              );
            }

            if (field.type === "textarea") {
              return (
                <Textarea
                  key={field.key}
                  label={field.label}
                  isRequired={field.required}
                  value={String(value ?? "")}
                  onValueChange={(v) => setValues((p) => ({ ...p, [field.key]: v }))}
                  isDisabled={field.readOnly}
                  placeholder={field.placeholder}
                  maxLength={field.maxLength}
                  errorMessage={error}
                  isInvalid={!!error}
                  classNames={{ inputWrapper: "rounded-xl" }}
                />
              );
            }

            // text / number
            return (
              <div key={field.key}>
                <Input
                  label={field.label}
                  type={field.type === "number" ? "number" : "text"}
                  isRequired={field.required}
                  value={String(value ?? "")}
                  onValueChange={(v) => setValues((p) => ({ ...p, [field.key]: v }))}
                  isReadOnly={field.readOnly}
                  placeholder={field.placeholder}
                  maxLength={field.maxLength}
                  min={field.min}
                  max={field.max}
                  errorMessage={error}
                  isInvalid={!!error}
                  classNames={{ inputWrapper: "rounded-xl" }}
                />
                {field.warning && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "0.375rem",
                      marginTop: "0.375rem",
                      padding: "0.5rem 0.625rem",
                      background: COLORS.warningSoft,
                      borderRadius: "0.5rem",
                      fontSize: "0.75rem",
                      color: COLORS.warningText,
                    }}
                  >
                    <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                    {field.warning}
                  </div>
                )}
              </div>
            );
          })}
        </ModalBody>
        <ModalFooter>
          <Button
            variant="flat"
            onPress={onClose}
            isDisabled={isLoading}
            style={{ borderRadius: "0.625rem" }}
          >
            Cancelar
          </Button>
          <Button
            onPress={handleSubmit}
            isLoading={isLoading}
            style={{
              background: COLORS.lime,
              color: COLORS.dark,
              fontWeight: 600,
              borderRadius: "0.625rem",
            }}
          >
            {submitLabel}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
