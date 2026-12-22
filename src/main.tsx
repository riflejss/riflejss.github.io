import React from 'react';
import ReactDOM from 'react-dom/client';
import { RiflePeer } from './RiflePeer';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <main
      style={{
        minHeight: '100vh',
        background: '#f6f8fa',
        padding: '2rem 1rem',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <div style={{ maxWidth: '940px', margin: '0 auto 1.5rem', textAlign: 'center' }}>
        <h1 style={{ margin: '0 0 0.5rem' }}>RifleJS</h1>
        <p style={{ margin: 0, color: '#57606a' }}>
          Open-source React + TypeScript WebRTC component on{' '}
          <a href="https://github.com/riflejss/riflejss.github.io" target="_blank" rel="noreferrer">
            GitHub
          </a>
          . Copy Peer A&apos;s ID into Peer B (or open another browser tab) to connect.
        </p>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1.5rem',
          justifyContent: 'center',
        }}
      >
        <RiflePeer title="Peer A" />
        <RiflePeer title="Peer B" />
      </div>
    </main>
  </React.StrictMode>
);
