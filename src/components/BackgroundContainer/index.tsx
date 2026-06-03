import type { ReactNode, JSX, CSSProperties } from 'react';
import { Box } from '@mui/material';

interface Props {
  children: ReactNode;
}

const backgroundStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'space-between',
  minHeight: '10vh',
  padding: '2rem',
};

export function BackgroundContainer({ children }: Props): JSX.Element {
  return (
    <div style={backgroundStyle}>
      <Box
        sx={{
          width: '100%',
        }}
      >
        {children}
      </Box>
    </div>
  );
}
