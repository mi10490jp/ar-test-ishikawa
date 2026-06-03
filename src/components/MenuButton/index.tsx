import type { MouseEventHandler, JSX } from 'react';
import { IconButton } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';

type Props = {
  isOpened: boolean | undefined;
  onClick: MouseEventHandler<HTMLButtonElement> | undefined;
};

export function MenuButton({
  isOpened = false,
  onClick,
}: Props): JSX.Element | undefined {
  return (
    <div
      style={{
        position: 'fixed',
        top: '1rem',
        left: '1rem',
        zIndex: 20,
      }}
    >
      <IconButton
        sx={{
          width: '42px',
          height: '42px',
          backgroundColor: isOpened ? 'gray' : 'white',
          border: '1px solid #777',
          borderRadius: '50%',
          '&:hover': {
            backgroundColor: isOpened ? 'gray' : 'white',
          },
        }}
        onClick={onClick}
      >
        {isOpened ? (
          <MenuIcon sx={{ color: 'white' }} />
        ) : (
          <MenuIcon sx={{ color: 'black' }} />
        )}
      </IconButton>
    </div>
  );
}
