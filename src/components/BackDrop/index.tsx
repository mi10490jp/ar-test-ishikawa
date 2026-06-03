import type { JSX } from 'react';
import { Box, Typography } from '@mui/material';

type Props = {
  message: string;
};

export function BackDrop({ message }: Props): JSX.Element {
  return (
    <Box
      sx={{
        display: 'flex',
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        justifyContent: 'center',
        alignItems: 'center',
        textAlign: 'center',
        backgroundColor: 'black',
        opacity: 0.5,
        zIndex: 10,
      }}
    >
      <Typography sx={{ color: 'white', fontWeight: 'bold' }}>
        {message}
      </Typography>
    </Box>
  );
}
