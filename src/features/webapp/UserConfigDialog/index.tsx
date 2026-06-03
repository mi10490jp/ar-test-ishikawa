'use client';
import { type JSX, useCallback } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogTitle,
  Box,
  type SelectChangeEvent,
} from '@mui/material';
import { I18n } from 'aws-amplify/utils';
import { SelectBoxWebapp } from '@/components/SelectBoxWebapp';
import { useUser } from '@/contexts/userContext';
import { useUserConfig } from '@/hooks/useUserConfig';
import {
  isValidGender,
  isValidAge,
  userGenders,
  userAges,
} from '@/utils/userConfigUtil';

type Props = {
  open: boolean;
  onClose?: () => void;
};
export function UserConfigDialog({ open, onClose }: Props): JSX.Element {
  const { loginUser, setNewLoginUser } = useUser();

  const {
    userGender,
    setUserGender,
    userAge,
    setUserAge,
    resetUserConfigData,
  } = useUserConfig(loginUser?.gender, loginUser?.age);

  const closeDialog = useCallback(() => {
    if (onClose != null) {
      onClose();
    }
  }, [onClose]);

  const onGenderChange = (event: SelectChangeEvent) => {
    if (isValidGender(event.target.value)) {
      setUserGender(event.target.value);
    }
  };

  const onAgeChange = (event: SelectChangeEvent) => {
    if (isValidAge(event.target.value)) {
      setUserAge(event.target.value);
    }
  };

  // localStorage に設定を書きこむ
  const onSave = () => {
    setNewLoginUser(userGender, userAge); // ユーザーコンテキストの情報を再設定
    closeDialog();
  };

  const onCancel = () => {
    resetUserConfigData();
    closeDialog();
  };

  return (
    <div>
      <Dialog
        open={open}
        aria-labelledby={`userconfig-title`}
        aria-describedby={`userconfig-description`}
        sx={{
          '& .MuiDialog-paper': {
            position: 'absolute',
            top: '0px',
            width: '95%',
          },
        }}
      >
        <DialogTitle
          id={`userconfig-title`}
          sx={{
            overflowWrap: 'break-word',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          {I18n.get('UserConfig') as string}
        </DialogTitle>
        <DialogActions
          disableSpacing
          sx={{
            overflowWrap: 'break-word',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: 'auto',
            padding: '16px',
            textAlign: 'center',
          }}
        >
          <SelectBoxWebapp
            id={'user-gender'}
            label={I18n.get('UserGender') as string}
            value={userGender}
            onChange={onGenderChange}
            selectItems={userGenders()}
            formSize="small"
            width="60%"
            itemName={I18n.get('UserGender') as string}
          ></SelectBoxWebapp>

          <SelectBoxWebapp
            id={'user-age'}
            label={I18n.get('UserAge') as string}
            value={userAge}
            onChange={onAgeChange}
            selectItems={userAges()}
            formSize="small"
            width="60%"
            itemName={I18n.get('UserAge') as string}
          ></SelectBoxWebapp>

          <Box sx={{ height: '32px' }}></Box>

          <Box
            sx={{
              display: 'flex',
              flexDirection: 'row',
              justifyContent: 'space-between',
              marginTop: '16px',
              width: '80%',
            }}
          >
            <Button
              variant="outlined"
              onClick={onCancel}
              sx={{ color: 'black', border: '1px solid grey' }}
              disabled={loginUser == null}
            >
              {I18n.get('Cancel') as string}
            </Button>
            <Button variant="contained" color="primary" onClick={onSave}>
              {I18n.get('Save') as string}
            </Button>
          </Box>
        </DialogActions>
      </Dialog>
    </div>
  );
}
