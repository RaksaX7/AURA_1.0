import { useEffect, useRef, useCallback } from 'react';
import { useChatStore } from '@/modules/chat/store';

export const useChatWebSocket = (roomId: string | null) => {
  const ws = useRef<WebSocket | null>(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;

  const { addMessage, updateMessage, removeMessage, setOnlineStatus, setTyping, markRoomRead } = useChatStore();

  // Handle connection lifecycle
  useEffect(() => {
    let isActive = true;
    let reconnectTimer: NodeJS.Timeout | null = null;

    const connect = () => {
      if (!roomId || !isActive) return;
      
      const token = localStorage.getItem('access_token');
      if (!token) {
        console.warn('Cannot connect to chat WS: missing access token');
        return;
      }

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws/chat/${roomId}/?token=${token}`;
      
      // Close existing connection if any
      if (ws.current) {
        ws.current.onopen = null;
        ws.current.onmessage = null;
        ws.current.onclose = null;
        ws.current.onerror = null;
        ws.current.close();
      }

      const socket = new WebSocket(wsUrl);
      ws.current = socket;

      socket.onopen = () => {
        if (!isActive) {
          socket.close();
          return;
        }
        console.log(`Chat WS Connected for room: ${roomId}`);
        reconnectAttempts.current = 0;
        markRoomRead(roomId);
      };

      socket.onmessage = (event) => {
        if (!isActive) return;
        const data = JSON.parse(event.data);
        
        switch (data.type) {
          case 'chat_message':
            addMessage(roomId, data.message);
            markRoomRead(roomId);
            break;
          case 'user_status':
            setOnlineStatus(data.user_id, data.is_online);
            break;
          case 'typing_indicator':
            setTyping(roomId, data.user_id, data.is_typing);
            break;
          case 'error':
            console.error(`Chat WS logic error [${data.code}]: ${data.message}`);
            break;
          case 'message_update':
            updateMessage(roomId, data.message);
            break;
          case 'message_delete':
            removeMessage(roomId, data.message.id);
            break;
          default:
            break;
        }
      };

      socket.onclose = (event) => {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onclose = null;
        socket.onerror = null;

        if (event.code !== 1000) {
          console.warn(`Chat WS Disconnected abnormally (${event.code}). Reason: ${event.reason || 'None'}`);
        } else {
          console.log('Chat WS Disconnected normally');
        }
        
        if (ws.current === socket) ws.current = null;
        
        // Auto reconnect with backoff if sill active
        if (isActive && reconnectAttempts.current < maxReconnectAttempts && event.code !== 4001 && event.code !== 4003) {
          const timeout = Math.pow(2, reconnectAttempts.current) * 1000;
          reconnectAttempts.current += 1;
          reconnectTimer = setTimeout(connect, timeout);
        }
      };

      socket.onerror = (error) => {
        if (!isActive) return;
        console.error('Chat WS Error', error);
        socket.close();
      };
    };

    const initialTimer = setTimeout(connect, 100);
    
    return () => {
      isActive = false;
      clearTimeout(initialTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      
      if (ws.current) {
        console.log('Cleaning up WS connection...');
        const socket = ws.current;
        socket.onopen = null;
        socket.onmessage = null;
        socket.onclose = null;
        socket.onerror = null;
        socket.close(1000, 'Component unmounting');
        ws.current = null;
      }
    };
  }, [roomId, addMessage, setOnlineStatus, setTyping, markRoomRead, updateMessage, removeMessage]);

  // Expose outgoing event emitters
  const sendTypingIndicator = useCallback((isTyping: boolean) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({
        type: 'typing_indicator',
        is_typing: isTyping,
      }));
    }
  }, []);

  const sendReadReceipt = useCallback(() => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({
        type: 'read_receipt'
      }));
    }
  }, []);

  return { sendTypingIndicator, sendReadReceipt };
};
