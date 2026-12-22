import React from 'react';
import ReactDOM from 'react-dom/client';
import { RiflePeer } from './RiflePeer';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <main
      style={{
        minHeight: '100vh',
        background:
          'radial-gradient(circle at 15% 15%, #e5f0dc 0%, transparent 45%), radial-gradient(circle at 85% 80%, #fdf3d7 0%, transparent 45%), #f4f7f1',
        padding: '3rem 1.25rem',
        fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
        color: '#1e2d22',
      }}
    >
      <div style={{ maxWidth: '940px', margin: '0 auto 2rem', textAlign: 'center' }}>
        <span
          style={{
            display: 'inline-block',
            background: '#dcf3e2',
            color: '#2f5d3a',
            fontWeight: 700,
            fontSize: '12px',
            padding: '4px 12px',
            borderRadius: '999px',
            marginBottom: '0.75rem',
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
          }}
        >
          WebRTC Peer-to-Peer for React
        </span>
        <h1
          style={{
            fontFamily: "'Fraunces', Georgia, serif",
            fontSize: '2.5rem',
            margin: '0 0 0.5rem',
            color: '#2f5d3a',
          }}
        >
          RifleJS
        </h1>
        <p style={{ margin: '0 auto 1rem', maxWidth: '580px', color: '#556b59', lineHeight: 1.6 }}>
          Zero-backend WebRTC data channels wrapped in a drop-in React component &amp; hook. Open
          two tabs, copy the Peer ID from one into the other, and start messaging.
        </p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
          <a
            href="/Docs/"
            style={{
              background: '#2f5d3a',
              color: '#fff',
              padding: '8px 18px',
              borderRadius: '999px',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '14px',
            }}
          >
            Read TSX / JSX Docs →
          </a>
          <a
            href="https://github.com/riflejss/"
            style={{
              background: '#ffffff',
              color: '#2f5d3a',
              border: '1px solid #d5e0cc',
              padding: '8px 18px',
              borderRadius: '999px',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '14px',
            }}
          >
            GitHub (@riflejss)
          </a>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1.5rem',
          justifyContent: 'center',
        }}
      >
        <RiflePeer title="Meadow Node" />
      </div>
    </main>
  </React.StrictMode>
);
