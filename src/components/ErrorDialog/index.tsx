import type { JSX } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';

type Props = {
  id: string;
  title: string;
  description: string;
  closeLabel: string;
  open: boolean;
  onClose?: () => void;
};

export function ErrorDialog({
  id,
  title,
  description,
  closeLabel,
  open,
  onClose,
}: Props): JSX.Element {
  return (
    <div>
      <Dialog
        open={open}
        onClose={onClose}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
        sx={{ width: '100vw', height: '100vh' }}
      >
        <DialogTitle id={`${id}-title`}>{title}</DialogTitle>
        <DialogContent>
          <DialogContentText
            id={`${id}-description`}
            style={{ whiteSpace: 'pre-line' }}
          >
            {description}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button
            variant="outlined"
            sx={{ color: 'black', border: '1px solid grey' }}
            onClick={onClose}
          >
            {closeLabel}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
