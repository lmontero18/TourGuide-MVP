"use client";

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Que prende o apaga (no hay texto visible al lado en todas las filas) */
  label: string;
  disabled?: boolean;
}

// Interruptor si/no (Configuracion: correos, avisos del equipo).
export function Switch({ checked, onChange, label, disabled }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className="tf-switch"
      onClick={() => onChange(!checked)}
    />
  );
}
