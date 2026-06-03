import type { JSX } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  CircularProgress,
} from '@mui/material';

type Props = {
  id: string;
  title?: string;
  description: string;
  disagreeLabel: string;
  onDisagree: () => void;
  agreeLabel: string;
  onAgree: () => void;
  open: boolean;
  onClose?: () => void;
  loading?: boolean;
};

export function ConfirmDialog({
  id,
  title,
  description,
  disagreeLabel,
  onDisagree,
  agreeLabel,
  onAgree,
  open,
  onClose,
  loading,
}: Props): JSX.Element {
  return (
    <div>
      <Dialog
        open={open}
        onClose={onClose}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
      >
        <DialogTitle
          id={`${id}-title`}
          sx={{
            overflowWrap: 'break-word',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          {title}
        </DialogTitle>
        <DialogContent>
          <DialogContentText
            id={`${id}-description`}
            sx={{
              overflowWrap: 'break-word',
              display: 'flex',
              justifyContent: 'center',
            }}
          >
            {description}
          </DialogContentText>
        </DialogContent>
        <DialogActions
          sx={{
            overflowWrap: 'break-word',
            display: 'flex',
            justifyContent: 'space-around',
          }}
        >
          <Button
            variant="outlined"
            sx={{ color: 'black', border: '1px solid grey' }}
            onClick={onDisagree}
          >
            {disagreeLabel}
          </Button>
          <Button
            variant="contained"
            sx={{ boxShadow: 'none' }}
            onClick={onAgree}
            disabled={loading != null && loading}
          >
            {loading != null && loading ? (
              <CircularProgress size="1.4rem" sx={{ color: 'grey' }} />
            ) : (
              agreeLabel
            )}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
