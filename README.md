# RifleJS

A lightweight, PeerJS-style **WebRTC peer-to-peer React component and hook** written in TypeScript with a sunlit Meadow UI theme.

Connect two browsers directly over an encrypted `RTCDataChannel`—across tabs, across cities, or across borders—with **zero backend servers to host**.

- **Site:** [https://riflejss.github.io](https://riflejss.github.io)
- **Full Documentation (TSX & JSX):** [https://riflejss.github.io/Docs](https://riflejss.github.io/Docs)
- **Example App (RifleDM):** [https://riflejss.github.io/RifleDM](https://riflejss.github.io/RifleDM)

---

## Features

- **Drop-In UI Component (`<RiflePeer />`):** Ready-to-use Meadow-styled card with one-click ID copy, live connection status badge, and message feed.
- **Headless React Hook (`useRiflePeer`):** Build your own custom P2P chat, game lobby, or collaborative tool while RifleJS manages the WebRTC lifecycle.
- **Zero-Backend Global Signaling:** Uses secure WebSockets (`wss://`) for the initial WebRTC handshake and STUN/TURN servers for NAT traversal—once paired, messages travel directly peer-to-peer.
- **TypeScript & JavaScript Ready:** Full `.d.ts` type definitions included out of the box.

---

## Why "RifleJS"?

Traditional chat apps bounce your messages off central servers and databases. **RifleJS** uses WebRTC with STUN/TURN traversal to **shoot encrypted data packets directly through routers and firewalls** straight to the other peer—fast, direct, and serverless.

---

## Installation

### Option 1: Add directly to your `package.json`
Add `"riflejs"` to your `"dependencies"` and run `npm install`:

```json
{
  "dependencies": {
    "riflejs": "github:riflejss/riflejss.github.io"
  }
}
```

### Option 2: Install via Terminal
```bash
npm install github:riflejss/riflejss.github.io
```

---

## Quick Start

### 1. Drop-In Component (`App.tsx` / `App.jsx`)
```tsx
import { RiflePeer } from 'riflejs';
import 'riflejs/styles.css';

export default function App() {
  return (
    <main style={{ padding: '2rem', display: 'flex', justifyContent: 'center' }}>
      <RiflePeer title="My P2P Node" />
    </main>
  );
}
```

### 2. Custom UI with `useRiflePeer` Hook
```tsx
import { useState } from 'react';
import { useRiflePeer } from 'riflejs';

export function CustomChat() {
  const [target, setTarget] = useState('');
  const [draft, setDraft] = useState('');

  const {
    peerId,
    status,
    signalReady,
    messages,
    connect,
    sendMessage,
    disconnect,
  } = useRiflePeer();

  return (
    <div>
      <p>Your ID: <strong>{peerId}</strong> ({status})</p>

      <input
        value={target}
        onChange={(e) => setTarget(e.target.value)}
        placeholder="Enter friend's Peer ID"
      />
      <button onClick={() => connect(target)} disabled={!signalReady}>
        Connect
      </button>
      <button onClick={disconnect}>Disconnect</button>

      <ul>
        {messages.map((msg) => (
          <li key={msg.id}>
            <strong>{msg.sender}:</strong> {msg.text}
          </li>
        ))}
      </ul>

      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Type a message..."
        disabled={status !== 'connected'}
      />
      <button
        onClick={() => {
          sendMessage(draft);
          setDraft('');
        }}
        disabled={status !== 'connected'}
      >
        Send
      </button>
    </div>
  );
}
```

---

## API Reference

### `<RiflePeer />` Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `customId` | `string` | Auto-generated (`rifle-xxxxxx`) | Optional custom ID for this peer node. |
| `title` | `string` | `"RifleJS P2P Node"` | Title displayed at the top of the card. |

### `useRiflePeer(customId?)` Return Values

| Property | Type | Description |
| :--- | :--- | :--- |
| `peerId` | `string` | Unique ID other peers use to connect to you. |
| `remoteId` | `string` | The ID of the currently connected peer. |
| `status` | `'disconnected' \| 'connecting' \| 'connected' \| 'error'` | Live WebRTC data channel connection state. |
| `signalReady` | `boolean` | `true` once connected to the global signaling relay. |
| `messages` | `RifleMessage[]` | Array of messages (`id`, `sender`, `text`, `timestamp`). |
| `connect(id)` | `(id: string) => Promise<void>` | Starts a WebRTC connection to the target Peer ID. |
| `sendMessage(text)` | `(text: string) => void` | Sends a message over the open `RTCDataChannel`. |
| `disconnect()` | `() => void` | Closes the active peer connection. |

---

## Contributing

Contributions, issues, and feature ideas are welcome! Feel free to open an issue or submit a pull request on [GitHub](https://github.com).

## License

MIT © We are licensed on the MIT license.
