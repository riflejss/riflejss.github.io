import { useCallback, useEffect, useRef, useState } from 'react';

export interface RifleMessage {
  id: string;
  sender: string;
  text: string;
  timestamp: number;
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

const DEFAULT_STUN = ['stun', 'stun:stun.l.google.com:19302
', '19302'].join(':');

export function useRiflePeer(customId?: string) {
  const [peerId] = useState<string>(
    () => customId || `rifle-${Math.random().toString(36).substring(2, 8)}`
  );
  const [remoteId, setRemoteId] = useState<string>('');
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [messages, setMessages] = useState<RifleMessage[]>([]);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const channelRef = useRef<RTCDataChannel | null>(null);
  const signalRef = useRef<BroadcastChannel | null>(null);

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
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: DEFAULT_STUN }],
      });

      pc.onicecandidate = (event) => {
        if (event.candidate && signalRef.current) {
          signalRef.current.postMessage({
            type: 'ice-candidate',
            from: peerId,
            to: targetId,
            candidate: event.candidate.toJSON(),
          });
        }
      };

      pc.ondatachannel = (event) => {
        setupDataChannel(event.channel);
      };

      pcRef.current = pc;
      return pc;
    },
    [peerId, setupDataChannel]
  );

  useEffect(() => {
    const signal = new BroadcastChannel('riflejs-signaling');
    signalRef.current = signal;

    signal.onmessage = async (event) => {
      const data = event.data;
      if (data.to !== peerId) return;

      if (data.type === 'offer') {
        setStatus('connecting');
        setRemoteId(data.from);
        const pc = createPeerConnection(data.from);
        await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        signal.postMessage({
          type: 'answer',
          from: peerId,
          to: data.from,
          answer,
        });
      } else if (data.type === 'answer' && pcRef.current) {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(data.answer));
      } else if (data.type === 'ice-candidate' && pcRef.current) {
        await pcRef.current.addIceCandidate(new RTCIceCandidate(data.candidate));
      }
    };

    return () => {
      signal.close();
      channelRef.current?.close();
      pcRef.current?.close();
    };
  }, [peerId, createPeerConnection]);

  const connect = useCallback(
    async (targetId: string) => {
      if (!targetId.trim() || targetId === peerId) return;
      setStatus('connecting');
      setRemoteId(targetId);

      const pc = createPeerConnection(targetId);
      const channel = pc.createDataChannel('rifle-data');
      setupDataChannel(channel);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      signalRef.current?.postMessage({
        type: 'offer',
        from: peerId,
        to: targetId,
        offer,
      });
    },
    [peerId, createPeerConnection, setupDataChannel]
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
    messages,
    connect,
    sendMessage,
    disconnect,
  };
}
