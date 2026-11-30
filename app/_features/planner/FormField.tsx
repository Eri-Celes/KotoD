import type { ReactNode } from 'react';

interface FormFieldProps {
  id: string;
  label: ReactNode;
  full?: boolean;
  children: ReactNode;
}

export default function FormField({ id, label, full = false, children }: FormFieldProps) {
  return (
    <div className={`field${full ? ' field-full' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}
