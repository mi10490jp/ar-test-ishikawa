'use client';
import { createContext, useCallback, useContext, useState } from 'react';
import type { JSX } from 'react';
import { I18n } from 'aws-amplify/utils';
import { ErrorDialog } from '@/components/ErrorDialog';

type ErrorDialogContextValue = {
  showErrorDialog: (title: string, message: string) => void;
  closeErrorDialog: () => void;
};

const ErrorDialogContext = createContext<ErrorDialogContextValue | undefined>(
  undefined,
);

export const ErrorDialogProvider = ({
  children,
}: {
  children: React.ReactNode;
}): JSX.Element => {
  const [errorDialog, setErrorDialog] = useState<{
    open: boolean;
    title: string;
    message: string;
  }>({
    open: false,
    title: '',
    message: '',
  });

  const showErrorDialog = useCallback((title: string, message: string) => {
    setErrorDialog({ open: true, title, message });
  }, []);

  const closeErrorDialog = useCallback(() => {
    setErrorDialog((prev) => ({
      open: false,
      title: prev.title,
      message: prev.message,
    }));
  }, []);

  return (
    <ErrorDialogContext.Provider value={{ showErrorDialog, closeErrorDialog }}>
      {children}

      <ErrorDialog
        id="error-dialog"
        title={I18n.get(errorDialog.title) as string}
        description={errorDialog.message}
        open={errorDialog.open}
        closeLabel={I18n.get('Close') as string}
        onClose={closeErrorDialog}
      />
    </ErrorDialogContext.Provider>
  );
};

export const useErrorDialog = (): ErrorDialogContextValue => {
  const context = useContext(ErrorDialogContext);
  if (context == null) {
    throw new Error('useErrorDialog must be used within a ErrorDialogProvider');
  }

  return context;
};
