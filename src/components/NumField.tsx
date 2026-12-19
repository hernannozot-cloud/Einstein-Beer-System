import { useEffect, useState } from 'react';

interface Props {
  value: number;
  onChange: (v: number) => void;
  placeholder?: string;
}

/** Campo numérico que acepta coma o punto decimal y deja escribir "1." sin borrarlo. */
export function NumField({ value, onChange, placeholder }: Props) {
  const [text, setText] = useState(value ? String(value) : '');

  useEffect(() => {
    const parsed = parseFloat(text.replace(',', '.'));
    if ((Number.isNaN(parsed) ? 0 : parsed) !== value) setText(value ? String(value) : '');
    // Solo sincronizar cuando el valor cambia desde afuera.
  }, [value]);

  return (
    <input
      inputMode="decimal"
      className="numfield"
      value={text}
      placeholder={placeholder ?? '0'}
      onChange={(e) => {
        const t = e.target.value;
        setText(t);
        const n = parseFloat(t.replace(',', '.'));
        onChange(Number.isNaN(n) ? 0 : n);
      }}
    />
  );
}
