'use client';
import { type JSX, useCallback } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogTitle,
  IconButton,
  Stack,
} from '@mui/material';
import { styled } from '@mui/system';
import { I18n } from 'aws-amplify/utils';
import { useRouter } from 'next/navigation';
import CloseIcon from '@mui/icons-material/Close';
import { useArUseNotifier } from '@/contexts/arUseNotifierContext';
import { useUser } from '@/contexts/userContext';

type Props = {
  onMenuItem1: () => void;
  open: boolean;
  onClose: () => void;
  cleanupThree?: () => void;
};

export const CloseButton = styled(IconButton)(({ theme }) => ({
  position: 'absolute',
  top: theme.spacing(1),
  right: theme.spacing(1),
}));

export function MenuPanel({
  onMenuItem1,
  open,
  onClose,
  cleanupThree,
}: Props): JSX.Element {
  const { signOut } = useUser();
  const { onLogout } = useArUseNotifier();
  const router = useRouter();

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const onSignOutButtonClick = useCallback(() => {
    if (cleanupThree != null) cleanupThree();
    router.push('/');
    signOut();
    onLogout(); // 通知用処理
    setTimeout(() => {
      location.reload();
    }, 500); // signOutの完了を待つ // 完全クリーンアップのためにリロード
  }, [cleanupThree, router, signOut, onLogout]);

  return (
    <div>
      <Dialog
        open={open}
        onClose={onClose}
        aria-labelledby={`menu-title`}
        aria-describedby={`menu-description`}
        sx={{
          '& .MuiDialog-paper': {
            position: 'absolute',
            top: '0px',
            width: '95%',
          },
        }}
      >
        <CloseButton onClick={handleClose}>
          <CloseIcon sx={{ color: 'black' }} />
        </CloseButton>
        <DialogTitle
          id={`menu-title`}
          sx={{
            overflowWrap: 'break-word',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          {I18n.get('Menu')}
        </DialogTitle>
        <DialogActions
          sx={{
            overflowWrap: 'break-word',
            display: 'flex',
            justifyContent: 'space-around',
          }}
        >
          <Stack
            direction="column"
            spacing={2}
            alignItems="center"
            sx={{
              width: '100%',
            }}
          >
            <Button
              variant="contained"
              sx={{
                width: '80%',
                backgroundColor: 'white',
                color: 'black',
                border: '1px solid #555',
                fontSize: '16px',
              }}
              onClick={onMenuItem1}
            >
              {I18n.get('UserConfig')}
            </Button>
            <Button
              variant="contained"
              sx={{
                width: '80%',
                backgroundColor: 'white',
                color: 'black',
                boxShadow: 'none',
              }}
              onClick={() => {
                onSignOutButtonClick();
              }}
            >
              {I18n.get('SignOut')}
            </Button>
          </Stack>
        </DialogActions>
      </Dialog>
    </div>
  );
}
