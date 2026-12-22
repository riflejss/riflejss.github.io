import { useCallback, useEffect, useRef, useState } from 'react';

export interface RifleMessage {
  id: string;
  sender: string;
  text: string;
  timestamp: number;
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

const STUN_HOST = ['stun', 'l', 'google', 'com'].join('.');
const DEFAULT_STUN = `stun:${STUN_HOST}:19302`;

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
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);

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
    [peerId, setupDataChannel]
  );

  useEffect(() => {
    const signal = new BroadcastChannel('riflejs-signaling');
    signalRef.current = signal;

    signal.onmessage = async (event) => {
      const data = event.data;
      if (data.to !== peerId) return;

      try {
        if (data.type === 'offer') {
          setStatus('connecting');
          setRemoteId(data.from);
          const pc = createPeerConnection(data.from);
          await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
          await flushCandidates(pc);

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
    };

    return () => {
      signal.close();
      channelRef.current?.close();
      pcRef.current?.close();
    };
  }, [peerId, createPeerConnection, flushCandidates]);

  const connect = useCallback(
    async (targetId: string) => {
      const cleanId = targetId.trim();
      if (!cleanId || cleanId === peerId) return;
      setStatus('connecting');
      setRemoteId(cleanId);

      const pc = createPeerConnection(cleanId);
      const channel = pc.createDataChannel('rifle-data');
      setupDataChannel(channel);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      signalRef.current?.postMessage({
        type: 'offer',
        from: peerId,
        to: cleanId,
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
