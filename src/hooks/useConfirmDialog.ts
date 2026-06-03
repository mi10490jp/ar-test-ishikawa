import { useState, useCallback } from 'react';

interface ConfirmDialogHook {
  confirmOpenBrowser: (url: string) => void;
  openBrowser: (url: string) => void;
  isDialogOpen: boolean;
  setIsDialogOpen: (isOpen: boolean) => void;
  onAgree: () => void;
  onDisagree: () => void;
  onClose: () => void;
}

// ----------------------------------------------
// ブラウザ表示確認ダイアログ
// ----------------------------------------------

export function useConfirmDialog(): ConfirmDialogHook {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [browserUrl, setBrowserUrl] = useState<string>();

  const confirmOpenBrowser = useCallback((url: string) => {
    setBrowserUrl(url);
    setIsDialogOpen(true);
  }, []);

  const openBrowser = useCallback((url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  }, []);

  const onAgree = useCallback(() => {
    if (browserUrl != null) {
      openBrowser(browserUrl);
    }
    setIsDialogOpen(false);
  }, [browserUrl, openBrowser]);

  const onDisagree = useCallback(() => {
    setIsDialogOpen(false);
  }, []);

  const onClose = useCallback(() => {
    setIsDialogOpen(false);
  }, []);

  return {
    confirmOpenBrowser,
    openBrowser,
    isDialogOpen,
    setIsDialogOpen,
    onAgree,
    onDisagree,
    onClose,
  };
}
