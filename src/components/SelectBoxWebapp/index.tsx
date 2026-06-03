import type { JSX } from 'react';
import {
  FormControl,
  Select,
  type SelectChangeEvent,
  MenuItem,
  Box,
} from '@mui/material';
import type { SelectItem } from '@/typesWebapp';

type Props = {
  id: string;
  label?: string;
  value?: string;
  disabled?: boolean;
  defaultValue?: string;
  onChange: (event: SelectChangeEvent) => void;
  selectItems: SelectItem[];
  formSize?: 'small' | 'medium';
  width?: string;
  itemName: string;
};

export function SelectBoxWebapp({
  id,
  value,
  disabled,
  defaultValue,
  onChange,
  selectItems,
  formSize,
  width = '100%',
  itemName,
}: Props): JSX.Element {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: '16px',
        width: '80%',
      }}
    >
      <span
        style={{
          display: 'inline',
          whiteSpace: 'nowrap',
        }}
      >
        {itemName}
      </span>
      <FormControl
        fullWidth
        margin="normal"
        size={formSize}
        sx={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'flex-end',
        }}
      >
        <Select
          id={id}
          labelId={`${id}-label`}
          onChange={onChange}
          value={value}
          defaultValue={defaultValue}
          sx={{
            width,
            height: '2.5rem',
            backgroundColor: 'white',
          }}
          disabled={disabled}
        >
          {selectItems.map((item) => (
            <MenuItem
              key={item.id}
              value={item.id}
              sx={{
                whiteSpace: 'normal',
                overflowWrap: 'anywhere',
              }}
            >
              {item.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Box>
  );
}
