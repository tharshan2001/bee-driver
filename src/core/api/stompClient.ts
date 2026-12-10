import { Client } from '@stomp/stompjs';
import api from './client';
import { getTokens } from '../storage/storage';

/** https://host/api -> wss://host/ws/websocket, the plain WebSocket behind the server's SockJS endpoint. */
const URL = `${(process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/api\/?$/, '').replace(/^http/, 'ws')}/ws/websocket`;

/**
 * Listens to the server's live feeds until the returned function is called, reconnecting by itself.
 * `onMessage` gets the topic and the message body.
 */
export function openLiveFeed(topics: string[], onMessage: (topic: string, body: any) => void): () => void {
  const client = new Client({
    brokerURL: URL,
    reconnectDelay: 5000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    // React Native's WebSocket drops the NULL that ends a STOMP frame.
    forceBinaryWSFrames: true,
    appendMissingNULLonIncoming: true,
  });
  client.beforeConnect = async () => {
    const tokens = await getTokens();
    client.connectHeaders = { Authorization: `Bearer ${tokens?.accessToken ?? ''}` };
  };
  client.onConnect = () => {
    if (__DEV__) console.log('[Live] Connected');
    topics.forEach((topic) => client.subscribe(topic, (message) => {
      try {
        onMessage(topic, JSON.parse(message.body));
      } catch {}
    }));
  };
  // Usually an expired token: any request renews it, and the next attempt picks the new one up.
  client.onStompError = () => { api.get('/driver/dashboard').catch(() => {}); };
  client.activate();
  return () => { client.deactivate(); };
}
