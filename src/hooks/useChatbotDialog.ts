import { useRef, useState, useCallback, useEffect } from 'react';
import { I18n } from 'aws-amplify/utils';
import { marked } from 'marked';
import {
  LOCAL_KEY_CHATBOT_HISTORY,
  MAX_CHATBOT_HISTORY_CHAR_COUNT,
  MAX_CHATBOT_HISTORY_LENGTH,
} from '@/consts/webapp';
import { type ChatParams, ChatState } from '@/typesWebapp/';

type Message = {
  id: number;
  text: string;
  isUser: boolean;
  isTypingEnable?: boolean; // タイピング効果を有効にするかどうか
};

interface ChatbotDialogHook {
  startChatProcess: (userMessage: string) => void;
  chatState: ChatState;
  infoMessage: string;
  inputText: string;
  setInputText: (text: string) => void;
  messages: Message[];
  typingActive: boolean;
  stopTyping: () => void;
  buttonDisable: boolean;
  setButtonDisable: (isDisable: boolean) => void;
  inputDisable: boolean;
  clearChatHistory: () => void;
}

// URLの開始を判定する関数
function isUrlStart(text: string, index: number): boolean {
  return (
    text.charAt(index) === 'h' &&
    (text.substring(index, index + 7) === 'http://' ||
      text.substring(index, index + 8) === 'https://')
  );
}

// バッファを取得する関数
function getBuffer(text: string, startIndex: number, isUrl: boolean): string {
  let buffer = '';
  for (let i = startIndex; i < text.length; i++) {
    const currentChar = text.charAt(i);
    if (
      isUrl &&
      (currentChar === ' ' || currentChar === '>' || currentChar === '<')
    ) {
      break;
    }
    if (!isUrl && currentChar === '>') {
      buffer += currentChar;
      break;
    }
    buffer += currentChar;
  }

  return buffer;
}
export function useChatbotDialog(
  getGoogleGeminiReply: (
    message: string,
    history: string,
    chatParams?: ChatParams,
  ) => Promise<string | null | undefined>,
  contentId?: string,
  chatParams?: ChatParams,
): ChatbotDialogHook {
  const isMounted = useRef(false);
  const messageIdRef = useRef<number>(1); // 初期値を1に設定
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatState, setChatState] = useState<ChatState>(ChatState.Suspended);
  const [infoMessage, setInfoMessage] = useState<string>('');
  const historyArrayRef = useRef<string[]>([]);
  const replyMessageRef = useRef<string>('');
  const [inputText, setInputText] = useState<string>('');
  const [typingActive, setTypingActive] = useState(false);
  const typingTimerRef = useRef<undefined | ReturnType<typeof setInterval>>(
    undefined,
  );
  const [buttonDisable, setButtonDisable] = useState(true);
  const [inputDisable, setInputDisable] = useState(false);

  const formatHistoryForApi = useCallback(() => {
    let history = '';
    if (historyArrayRef.current.length > 0) {
      // 文字列リストをJSON形式の1行文字列に変換
      history = JSON.stringify(historyArrayRef.current);
    }

    return history;
  }, []);

  const onFinish = useCallback(() => {
    setInputDisable(false);
    setChatState(ChatState.Suspended);
  }, [setInputDisable]);

  // タイプライター効果関数
  const addTypingEffect = useCallback(
    (message: Message, onFinish: () => void) => {
      let displayed = '';

      setTypingActive(true); // タイピングをアクティブに設定
      typingTimerRef.current = setInterval(() => {
        if (displayed.length < message.text.length) {
          const char = message.text.charAt(displayed.length);

          // URLまたはタグの場合は即座に表示、それ以外は1文字ずつ表示
          if (char === '<' || isUrlStart(message.text, displayed.length)) {
            const buffer = getBuffer(
              message.text,
              displayed.length,
              char === 'h',
            );
            displayed += buffer;
          } else {
            displayed += char;
          }

          setMessages((prevMessages) =>
            // eslint-disable-next-line max-nested-callbacks -- TODO: refactor
            prevMessages.map((m) =>
              m.id === message.id ? { ...m, text: displayed } : m,
            ),
          );
        } else {
          if (typingTimerRef.current != null) {
            clearInterval(typingTimerRef.current);
          }
          setMessages((prevMessages) =>
            // eslint-disable-next-line max-nested-callbacks -- TODO: refactor
            prevMessages.map((m) =>
              m.id === message.id ? { ...m, isTypingEnable: false } : m,
            ),
          );
          onFinish();
          setTypingActive(false); // タイピングを非アクティブに設定
        }
      }, 50); // 指定ms間隔で1文字ずつ表示
    },
    [],
  );

  const stopTyping = useCallback(() => {
    if (typingTimerRef.current != null) {
      clearInterval(typingTimerRef.current); // タイピングインターバルを停止
      setTypingActive(false);
      setMessages((prevMessages) =>
        prevMessages.map((m) => ({ ...m, isTypingEnable: false })),
      );
      onFinish();
    }
  }, [onFinish]);

  const trimHistory = useCallback(() => {
    // ヒストリーの配列数
    while (historyArrayRef.current.length > MAX_CHATBOT_HISTORY_LENGTH) {
      // 最初の二つを外す
      historyArrayRef.current = historyArrayRef.current.slice(2);
    }

    // ヒストリーの合計文字数
    let historyCharCount = historyArrayRef.current.reduce(
      (acc, curr) => acc + curr.length,
      0,
    );

    while (historyCharCount > MAX_CHATBOT_HISTORY_CHAR_COUNT) {
      // 最初の二つを外す
      historyArrayRef.current = historyArrayRef.current.slice(2);
      historyCharCount = historyArrayRef.current.reduce(
        (acc, curr) => acc + curr.length,
        0,
      );
    }
  }, []);

  const updateLocalStorage = useCallback(() => {
    if (contentId == null) return;

    const historiesJson =
      localStorage.getItem(LOCAL_KEY_CHATBOT_HISTORY) ?? '{}';
    const histories = JSON.parse(historiesJson) as Record<string, string[]>;
    histories[contentId] = historyArrayRef.current;
    const newHistoriesJson = JSON.stringify(histories);
    localStorage.setItem(LOCAL_KEY_CHATBOT_HISTORY, newHistoriesJson);
  }, [contentId]);

  const renderMessage = useCallback((message: string) => {
    const renderer = new marked.Renderer();
    renderer.link = (link) => {
      const titleAttr = link.title != null ? ` title="${link.title}"` : '';

      return `<a href="${link.href}" target="_blank" rel="noopener noreferrer"${titleAttr}>${link.text}</a>`;
    };

    return marked.parse(message, {
      async: false,
      renderer,
    });
  }, []);

  const restoreHistory = useCallback(
    (contentId: string) => {
      const historiesJson =
        localStorage.getItem(LOCAL_KEY_CHATBOT_HISTORY) ?? '{}';
      const histories = JSON.parse(historiesJson) as Record<string, string[]>;
      historyArrayRef.current = histories[contentId] ?? [];

      let isUser = true;
      for (const message of historyArrayRef.current) {
        const htmlContent = renderMessage(message);
        const newMessage = {
          id: messageIdRef.current++,
          text: htmlContent,
          isUser,
        };
        setMessages((prevMessages) => [...prevMessages, newMessage]);
        isUser = !isUser;
      }
    },
    [renderMessage, setMessages],
  );

  // チャットの処理を開始する
  const startChatProcess = useCallback(
    async (userMessage: string) => {
      if (userMessage === '') return;
      const newMsg: Message = {
        id: messageIdRef.current++, // 現在のIDを使用し、次にインクリメント
        text: userMessage,
        isUser: true,
        isTypingEnable: false, // ユーザーメッセージはタイピング効果は不要
      };

      setInputText(''); // 入力部をクリアする
      // message.idをキーとして使用することで、Reactがメッセージの識別を正確に行い、再レンダリングを最小限に抑えることができます。
      // 新しいメッセージを入力して送信すると、最後尾に追加されてスクロールします。
      setMessages((prevMessages) => [...prevMessages, newMsg]);

      setInputDisable(true);
      setButtonDisable(true);
      setInfoMessage(I18n.get('Waiting') as string);
      setChatState(ChatState.Processing);

      const history = formatHistoryForApi();

      let replyMessage: string | null | undefined = undefined;
      try {
        replyMessage = await getGoogleGeminiReply(
          userMessage,
          history,
          chatParams,
        );
      } catch (error) {
        console.error('Error in chatbotReply', error);
        setInfoMessage(I18n.get('ErrorOccurred') as string);
        setInputText(userMessage);
        setChatState(ChatState.Suspended);
        setInputDisable(false);
        setButtonDisable(false);

        replyMessageRef.current = replyMessage ?? '';

        return;
      }

      if (replyMessage != null) {
        const newReplyMsg: Message = {
          id: messageIdRef.current++, // 一意のIDを生成
          text: '', // 初期状態ではテキストを空に
          isUser: false,
          isTypingEnable: true, // タイピング効果を有効に
        };

        historyArrayRef.current.push(userMessage);
        historyArrayRef.current.push(replyMessage);
        trimHistory();
        updateLocalStorage();

        setInfoMessage('');
        setButtonDisable(false);

        setMessages((prevMessages) => [...prevMessages, newReplyMsg]);

        const htmlContent = renderMessage(replyMessage);
        addTypingEffect({ ...newReplyMsg, text: htmlContent }, onFinish); // 実際の返信テキストを引数に与える
      }
    },
    [
      addTypingEffect,
      chatParams,
      formatHistoryForApi,
      getGoogleGeminiReply,
      onFinish,
      renderMessage,
      trimHistory,
      updateLocalStorage,
    ],
  );

  const clearChatHistory = useCallback(() => {
    if (contentId == null) return;

    historyArrayRef.current = [];

    const historiesJson = localStorage.getItem(LOCAL_KEY_CHATBOT_HISTORY);
    if (historiesJson == null) return;

    const histories = JSON.parse(historiesJson) as Record<string, string[]>;
    histories[contentId] = [];
    const newHistoriesJson = JSON.stringify(histories);
    localStorage.setItem(LOCAL_KEY_CHATBOT_HISTORY, newHistoriesJson);

    setMessages([]);
  }, [contentId]);

  useEffect(() => {
    if (contentId == null || isMounted.current) return;

    isMounted.current = true;
    restoreHistory(contentId);
  }, [contentId, restoreHistory]);

  return {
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
  };
}
