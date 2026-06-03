'use client';
import { type JSX, useState, useCallback } from 'react';
import { MenuButton } from '@/components/MenuButton';
import { MenuPanel } from '@/features/webapp/MenuPanel';
import { UserConfigDialog } from '@/features/webapp/UserConfigDialog';

type Props = {
  cleanupThree?: () => void;
};

export function MenuMain({ cleanupThree }: Props): JSX.Element {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => {
    setMenuOpen(false);
  }, []);
  const onMenuButtonClick = useCallback(() => {
    setMenuOpen(!menuOpen);
  }, [menuOpen]);

  const [userConfigOpen, setUserConfigOpen] = useState(false);
  const openUserConfig = useCallback(() => {
    setUserConfigOpen(true);
  }, []);
  const closeUserConfig = useCallback(() => {
    setUserConfigOpen(false);
  }, []);

  return (
    <>
      <MenuButton isOpened={menuOpen} onClick={onMenuButtonClick} />
      <MenuPanel
        onMenuItem1={openUserConfig}
        open={menuOpen}
        onClose={closeMenu}
        cleanupThree={cleanupThree}
      />
      <UserConfigDialog open={userConfigOpen} onClose={closeUserConfig} />
    </>
  );
}
