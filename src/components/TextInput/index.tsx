import type { ChangeEvent, JSX } from 'react';
import { TextField } from '@mui/material';

type Props = {
  label?: string;
  required?: boolean;
  disabled?: boolean;
  error?: boolean;
  type?: string;
  placeholder?: string;
  helperText?: string;
  value?: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
};

export function TextInput({
  label,
  required,
  disabled,
  error,
  type,
  placeholder,
  helperText,
  value,
  onChange,
}: Props): JSX.Element {
  return (
    <TextField
      label={label}
      required={required}
      disabled={disabled}
      error={error}
      type={type}
      placeholder={placeholder}
      helperText={helperText}
      value={value}
      onChange={onChange}
      variant="outlined"
      size="small"
      fullWidth={true}
      slotProps={{ inputLabel: { shrink: true } }}
    />
  );
}
