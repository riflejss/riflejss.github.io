import React, { useState } from 'react';
import { useRiflePeer } from './useRiflePeer';
import './RiflePeer.css';

export interface RiflePeerProps {
  customId?: string;
  title?: string;
}

export const RiflePeer: React.FC<RiflePeerProps> = ({
  customId,
  title = 'RifleJS P2P Node',
}) => {
  const {
    peerId,
    remoteId,
    status,
    signalReady,
    messages,
    connect,
    sendMessage,
    disconnect,
  } = useRiflePeer(customId);

  const [targetInput, setTargetInput] = useState('');
  const [draft, setDraft] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(peerId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    connect(targetInput);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    sendMessage(draft);
    setDraft('');
  };

  return (
    <section className="rifle-card" aria-label={title}>
      <header className="rifle-header">
        <strong>{title}</strong>
        <span className={`rifle-badge rifle-badge--${status}`}>{status}</span>
      </header>

      <div className="rifle-id-box">
        <span>
          Your ID: <code>{peerId}</code>
        </span>
        <button type="button" className="rifle-btn" onClick={handleCopy}>
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>

      {status !== 'connected' ? (
        <form className="rifle-row" onSubmit={handleConnect}>
          <input
            className="rifle-input"
            type="text"
            placeholder="Enter remote Peer ID..."
            value={targetInput}
            onChange={(e) => setTargetInput(e.target.value)}
            aria-label="Remote Peer ID"
          />
          <button
            type="submit"
            className="rifle-btn"
            disabled={!targetInput.trim() || !signalReady}
          >
            {signalReady ? 'Connect' : 'Warming up...'}
          </button>
        </form>
      ) : (
        <div className="rifle-row">
          <span style={{ flex: 1, fontSize: '13px', alignSelf: 'center' }}>
            Connected to <code>{remoteId}</code>
          </span>
          <button
            type="button"
            className="rifle-btn rifle-btn--danger"
            onClick={disconnect}
          >
            Disconnect
          </button>
        </div>
      )}

      <div className="rifle-messages" role="log" aria-live="polite">
        {messages.length === 0 ? (
          <span style={{ color: '#556b59', fontSize: '13px' }}>
            {signalReady
              ? 'Ready! Share your ID with a friend anywhere or open another tab to connect.'
              : 'Connecting to signaling relay...'}
          </span>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`rifle-msg ${
                m.sender === peerId ? 'rifle-msg--self' : 'rifle-msg--peer'
              }`}
            >
              {m.text}
            </div>
          ))
        )}
      </div>

      <form className="rifle-row" onSubmit={handleSend} style={{ marginBottom: 0 }}>
        <input
          className="rifle-input"
          type="text"
          placeholder="Send a P2P message..."
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={status !== 'connected'}
          aria-label="Message text"
        />
        <button
          type="submit"
          className="rifle-btn"
          disabled={status !== 'connected' || !draft.trim()}
        >
          Send
        </button>
      </form>
    </section>
  );
};
