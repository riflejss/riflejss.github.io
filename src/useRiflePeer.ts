import { useCallback, useEffect, useRef, useState } from 'react';
import mqtt, { MqttClient } from 'mqtt';

export interface RifleMessage {
  id: string;
  sender: string;
  text: string;
  timestamp: number;
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

const STUN_HOST = ['stun', 'l', 'google', 'com'].join('.');
const DEFAULT_STUN = `stun:${STUN_HOST}:19302`;
const SIGNAL_BROKER = 'wss://broker.emqx.io:8084/mqtt';
const TOPIC_PREFIX = 'riflejs/v1/signal';

export function useRiflePeer(customId?: string) {
  const [peerId] = useState<string>(
    () => customId || `rifle-${Math.random().toString(36).substring(2, 8)}`
  );
  const [remoteId, setRemoteId] = useState<string>('');
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [signalReady, setSignalReady] = useState<boolean>(false);
  const [messages, setMessages] = useState<RifleMessage[]>([]);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const channelRef = useRef<RTCDataChannel | null>(null);
  const clientRef = useRef<MqttClient | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);

  const publishSignal = useCallback(
    (targetId: string, payload: Record<string, unknown>) => {
      if (!clientRef.current?.connected) return;
      clientRef.current.publish(
        `${TOPIC_PREFIX}/${targetId}`,
        JSON.stringify({ ...payload, from: peerId })
      );
    },
    [peerId]
  );

  const flushCandidates = useCallback(async (pc: RTCPeerConnection) => {
    while (pendingCandidatesRef.current.length > 0) {
      const candidate = pendingCandidatesRef.current.shift();
      if (candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
      }
    }
  }, []);

  const setupDataChannel = useCallback((channel: RTCDataChannel) => {
    channelRef.current = channel;

    channel.onopen = () => setStatus('connected');
    channel.onclose = () => setStatus('disconnected');
    channel.onerror = () => setStatus('error');

    channel.onmessage = (event) => {
      try {
        const parsed: RifleMessage = JSON.parse(event.data);
        setMessages((prev) => [...prev, parsed]);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            sender: 'peer',
            text: String(event.data),
            timestamp: Date.now(),
          },
        ]);
      }
    };
  }, []);

  const createPeerConnection = useCallback(
    (targetId: string) => {
      pcRef.current?.close();
      pendingCandidatesRef.current = [];

      const pc = new RTCPeerConnection({
        iceServers: [
          { urls: DEFAULT_STUN },
          { urls: 'stun:https://google.com' },
        ],
      });

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          publishSignal(targetId, {
            type: 'ice-candidate',
            candidate: event.candidate.toJSON(),
          });
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') setStatus('connected');
        if (pc.connectionState === 'failed') setStatus('error');
        if (pc.connectionState === 'disconnected' || pc.connectionState === 'closed') {
          setStatus('disconnected');
        }
      };

      pc.ondatachannel = (event) => {
        setupDataChannel(event.channel);
      };

      pcRef.current = pc;
      return pc;
    },
    [publishSignal, setupDataChannel]
  );

  useEffect(() => {
    const client = mqtt.connect(SIGNAL_BROKER, {
      clientId: `${peerId}-${Math.random().toString(36).substring(2, 6)}`,
      clean: true,
      reconnectPeriod: 3000,
    });
    clientRef.current = client;

    client.on('connect', () => {
      client.subscribe(`${TOPIC_PREFIX}/${peerId}`, (err) => {
        if (!err) setSignalReady(true);
      });
    });

    client.on('close', () => setSignalReady(false));

    client.on('message', async (_topic, rawPayload) => {
      try {
        const data = JSON.parse(rawPayload.toString());
        if (!data.from || data.from === peerId) return;

        if (data.type === 'offer') {
          setStatus('connecting');
          setRemoteId(data.from);
          const pc = createPeerConnection(data.from);
          await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
          await flushCandidates(pc);

          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);

          publishSignal(data.from, {
            type: 'answer',
            answer,
          });
        } else if (data.type === 'answer' && pcRef.current) {
          await pcRef.current.setRemoteDescription(new RTCSessionDescription(data.answer));
          await flushCandidates(pcRef.current);
        } else if (data.type === 'ice-candidate') {
          const pc = pcRef.current;
          if (pc && pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
          } else {
            pendingCandidatesRef.current.push(data.candidate);
          }
        }
      } catch {
        setStatus('error');
      }
    });

    return () => {
      client.end(true);
      channelRef.current?.close();
      pcRef.current?.close();
    };
  }, [peerId, createPeerConnection, flushCandidates, publishSignal]);

  const connect = useCallback(
    async (targetId: string) => {
      const cleanId = targetId.trim();
      if (!cleanId || cleanId === peerId || !signalReady) return;
      setStatus('connecting');
      setRemoteId(cleanId);

      const pc = createPeerConnection(cleanId);
      const channel = pc.createDataChannel('rifle-data');
      setupDataChannel(channel);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      publishSignal(cleanId, {
        type: 'offer',
        offer,
      });
    },
    [peerId, signalReady, createPeerConnection, setupDataChannel, publishSignal]
  );

  const sendMessage = useCallback(
    (text: string) => {
      if (!text.trim() || channelRef.current?.readyState !== 'open') return;
      const msg: RifleMessage = {
        id: crypto.randomUUID(),
        sender: peerId,
        text: text.trim(),
        timestamp: Date.now(),
      };
      channelRef.current.send(JSON.stringify(msg));
      setMessages((prev) => [...prev, msg]);
    },
    [peerId]
  );

  const disconnect = useCallback(() => {
    channelRef.current?.close();
    pcRef.current?.close();
    setStatus('disconnected');
    setRemoteId('');
  }, []);

  return {
    peerId,
    remoteId,
    status,
    signalReady,
    messages,
    connect,
    sendMessage,
    disconnect,
  };
}
