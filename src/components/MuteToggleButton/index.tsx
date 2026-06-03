import type { MouseEventHandler, JSX } from 'react';
import { IconButton } from '@mui/material';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';

type Props = {
  mute: boolean | undefined;
  onClick: MouseEventHandler<HTMLButtonElement> | undefined;
};

export function MuteToggleButton({
  mute,
  onClick,
}: Props): JSX.Element | undefined {
  if (mute == null) return undefined;

  return (
    <div
      style={{
        position: 'fixed',
        top: '1rem',
        right: '1rem',
        zIndex: 10,
      }}
    >
      <IconButton
        sx={{
          width: '42px',
          height: '42px',
          backgroundColor: mute ? 'gray' : '#055BFF',
          borderRadius: '50%',
          '&:hover': {
            backgroundColor: mute ? '#808080' : '#0452E5',
          },
        }}
        onClick={onClick}
      >
        {mute ? (
          <VolumeOffIcon sx={{ color: 'white' }} />
        ) : (
          <VolumeUpIcon sx={{ color: 'white' }} />
        )}
      </IconButton>
    </div>
  );
}
