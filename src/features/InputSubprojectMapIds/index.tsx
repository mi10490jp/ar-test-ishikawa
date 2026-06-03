'use client';
import type { JSX } from 'react';
import { Box, Button, CircularProgress } from '@mui/material';
import { I18n } from 'aws-amplify/utils';
import { TextInput } from '@/components/TextInput';
import { useSubprojectMapIdsForm } from '@/hooks/useSubprojectMapIdsForm';

export function InputSubprojectMapIds(): JSX.Element {
  const {
    subprojectId,
    subprojectIdHelper,
    onSubprojectIdChange,
    mapId,
    mapIdHelper,
    onMapIdChange,
    onSubmit,
    submitDisabled,
    loading,
  } = useSubprojectMapIdsForm();

  return (
    <>
      <TextInput
        required={true}
        disabled={loading}
        label={I18n.get('SubprojectID') as string}
        helperText={subprojectIdHelper}
        error={subprojectIdHelper != null || mapIdHelper != null}
        value={subprojectId ?? ''}
        onChange={onSubprojectIdChange}
      />
      <Box sx={{ padding: '0.5rem' }} />
      <TextInput
        required={true}
        disabled={loading}
        label={I18n.get('MapID') as string}
        helperText={mapIdHelper}
        error={subprojectIdHelper != null || mapIdHelper != null}
        value={mapId ?? ''}
        onChange={onMapIdChange}
      />
      <Box sx={{ padding: '0.5rem' }} />
      <Box sx={{ display: 'flex', justifyContent: 'end' }}>
        <Button
          variant="contained"
          onClick={onSubmit}
          sx={{ boxShadow: 'none' }}
          disabled={submitDisabled || loading}
        >
          {loading ? (
            <CircularProgress size="1rem" sx={{ color: 'grey' }} />
          ) : (
            (I18n.get('Send') as string)
          )}
        </Button>
      </Box>
    </>
  );
}
