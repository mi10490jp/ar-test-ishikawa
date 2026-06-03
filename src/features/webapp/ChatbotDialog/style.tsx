import { Box, IconButton, Paper } from '@mui/material';
import { styled } from '@mui/system';

// -----------------------------------------------------
// UIスタイルの定義
// -----------------------------------------------------

export const ChatContainer = styled(Paper)(() => ({
  position: 'fixed',
  height: '70vh',
  width: '100vw',
  bottom: 0,
  zIndex: 20,
  display: 'flex',
  flexDirection: 'column',
  backgroundColor: 'rgba(0, 0, 0, 0.6)',
  overflow: 'hidden',
}));

export const MessagesContainer = styled(Box)({
  flex: 1,
  overflowY: 'auto',
  padding: '20px',
  '&::-webkit-scrollbar': {
    width: '6px',
  },
  '&::-webkit-scrollbar-track': {
    background: '#f1f1f1',
  },
  '&::-webkit-scrollbar-thumb': {
    background: '#888',
    borderRadius: '3px',
  },
  color: 'white', // テキストカラーを設定
});

export const MessageBubble = styled(Box)(() => ({
  display: 'flex',
  flexDirection: 'column', // 縦方向に配置
  alignItems: 'flex-start',
  marginBottom: '16px',
}));

export const MessageContent = styled(Paper)(() => ({
  maxWidth: '95%',
  marginLeft: '12px',
  backgroundColor: 'rgba(0, 0, 0, 0.0)',
  borderRadius: '0px',
  color: 'white',
  boxShadow: 'none', // 矩形の影を非表示
  border: 'none', // 枠線を非表示
}));

export const InfoMessageContainer = styled(Box)(() => ({
  display: 'flex',
  justifyContent: 'flex-end', // 右寄せ
  width: '95%', // 横幅をコンテナ全体に設定
  color: 'yellow', // テキストの色を変更
}));

export const InputContainer = styled(Box)(() => ({
  position: 'relative',
  left: 0,
  right: 0,
  bottom: 0,
  padding: '10px',
  borderTop: '1px solid rgba(0, 0, 0, 0.1)',
  backgroundColor: 'white',
}));

export const CloseButton = styled(IconButton)(({ theme }) => ({
  position: 'absolute',
  top: theme.spacing(1),
  right: theme.spacing(1),
}));

export const DeleteChatHistoryButton = styled(IconButton)(({ theme }) => ({
  position: 'absolute',
  top: theme.spacing(1),
  right: theme.spacing(5),
}));
