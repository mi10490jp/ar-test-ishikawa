'use client';
import type { JSX } from 'react';
import { useEffect, useRef, useCallback, useState } from 'react';
import {
  TextField,
  IconButton,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
} from '@mui/material';
import { I18n } from 'aws-amplify/utils';
import parse from 'html-react-parser';
import CloseIcon from '@mui/icons-material/Close';
import DeleteIcon from '@mui/icons-material/Delete';
import SendIcon from '@mui/icons-material/Send';
import StopIcon from '@mui/icons-material/Stop';
import {
  ChatContainer,
  CloseButton,
  MessagesContainer,
  MessageBubble,
  MessageContent,
  InfoMessageContainer,
  InputContainer,
  DeleteChatHistoryButton,
} from './style';
import { useChatbotDialog } from '@/hooks/useChatbotDialog';
import { useLazyOidcApi } from '@/hooks/useLazyOidcApi';
import { type ChatParams, ChatState } from '@/typesWebapp/';

// -----------------------------------------------------
// ここからChatbotDialogコンポーネント
// -----------------------------------------------------

type Props = {
  onChatClose: () => void;
  contentId?: string;
  chatParams?: ChatParams;
};

export const ChatbotDialog = ({
  onChatClose,
  contentId,
  chatParams,
}: Props): JSX.Element => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const { getGoogleGeminiReply } = useLazyOidcApi();

  const {
    startChatProcess,
    chatState,
    infoMessage,
    inputText,
    setInputText,
    messages,
    typingActive,
    stopTyping,
    buttonDisable,
    setButtonDisable,
    inputDisable,
    clearChatHistory,
  } = useChatbotDialog(getGoogleGeminiReply, contentId, chatParams);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleClose = useCallback(() => {
    onChatClose();
  }, [onChatClose]);

  // チャットの外側をタップした時のイベントハンドラ
  const handleTouchOutside = useCallback(
    (event: TouchEvent) => {
      if (!(event.target instanceof HTMLElement)) return;

      if (
        containerRef.current?.contains(event.target) === false &&
        dialogRef.current?.contains(event.target) === false
      ) {
        handleClose();
      }
    },
    [handleClose],
  );

  useEffect(() => {
    // イベントリスナーを追加
    document.addEventListener('touchstart', handleTouchOutside);

    return () => {
      // クリーンアップ時にイベントリスナーを削除
      document.removeEventListener('touchstart', handleTouchOutside);
    };
  }, [handleTouchOutside]);

  const handleSendMessage = useCallback(() => {
    if (buttonDisable) return;

    if (typingActive) {
      stopTyping();
    } else {
      startChatProcess(inputText);
    }
  }, [buttonDisable, inputText, startChatProcess, stopTyping, typingActive]);

  const handleBlur = useCallback(() => {
    setTimeout(() => {
      window.scrollTo(0, 0);
    }, 10);
  }, []);

  useEffect(() => {
    if (inputText.trim() !== '') {
      setButtonDisable(false);
    } else {
      setButtonDisable(true);
    }
  }, [chatState, inputText, setButtonDisable]);

  const handleClearHistory = () => {
    setIsConfirmDialogOpen(true);
  };

  const handleConfirmClear = () => {
    clearChatHistory();
    setIsConfirmDialogOpen(false);
  };

  return (
    <>
      <ChatContainer ref={containerRef}>
        <CloseButton onClick={handleClose}>
          <CloseIcon sx={{ color: 'white' }} />
        </CloseButton>
        {messages.length > 0 && (
          <DeleteChatHistoryButton
            disabled={inputDisable}
            onClick={handleClearHistory}
          >
            <DeleteIcon sx={{ color: 'white' }} />
          </DeleteChatHistoryButton>
        )}
        <MessagesContainer>
          {messages.map((message) => (
            <MessageBubble key={message.id}>
              {message.isUser ? I18n.get('You') : I18n.get('Gemini')}
              <MessageContent>
                <div style={{ whiteSpace: 'pre-wrap' }}>
                  {parse(message.text)}
                </div>
              </MessageContent>
            </MessageBubble>
          ))}
          <div ref={messagesEndRef} />
        </MessagesContainer>
        <InfoMessageContainer>{infoMessage}</InfoMessageContainer>
        <InputContainer>
          <Stack
            direction="row"
            spacing={2}
            alignItems="center"
            sx={{ paddingLeft: '48px' }}
          >
            <TextField
              fullWidth
              multiline
              maxRows={4}
              value={inputText}
              onChange={(e) => {
                setInputText(e.target.value);
              }}
              disabled={inputDisable}
              onBlur={handleBlur}
              placeholder="Message"
              size="small"
              variant="outlined"
              sx={{
                backgroundColor: 'white',
                '& .MuiOutlinedInput-root': {
                  borderRadius: '16px',
                },
              }}
              aria-label="inputTextField"
            />
            <IconButton
              onClick={handleSendMessage}
              aria-label="Send message"
              sx={{
                width: '42px',
                height: '42px',
                backgroundColor: buttonDisable ? 'gray' : '#055BFF',
                borderRadius: '50%',
                '&:hover': {
                  backgroundColor: buttonDisable ? 'gray' : '#0452E5',
                },
              }}
            >
              {chatState === ChatState.Processing ? (
                <StopIcon sx={{ color: 'white' }} />
              ) : (
                <SendIcon sx={{ color: 'white' }} />
              )}
            </IconButton>
          </Stack>
        </InputContainer>
      </ChatContainer>

      <Dialog
        ref={dialogRef}
        open={isConfirmDialogOpen}
        onClose={() => {
          setIsConfirmDialogOpen(false);
        }}
      >
        <DialogTitle>{I18n.get('DeleteChatHistory')}</DialogTitle>
        <DialogContent>{I18n.get('ConfirmDeleteChatHistory')}</DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setIsConfirmDialogOpen(false);
            }}
          >
            {I18n.get('Cancel')}
          </Button>
          <Button
            onClick={handleConfirmClear}
            color="error"
            variant="contained"
          >
            {I18n.get('Delete')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};
