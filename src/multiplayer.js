// Serverless Multiplayer Engine for Grand Chef Hotel 3D!
// Supports 3 zero-backend modes:
// 1. WebRTC Online P2P Room Codes (PeerJS browser-to-browser DataChannels — no custom backend!)
// 2. Same-Device / Multi-Tab P2P (BroadcastChannel API — zero internet/server needed!)
// 3. Local 2-Player Co-Op on One Keyboard (Chef 1: WASD + E, Chef 2: Arrow Keys + Enter/Slash!)

import Peer from 'peerjs';

const ROOM_PREFIX = 'grand-chef-hotel-3d-';

function randomCode(len = 5) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export class ServerlessMultiplayer {
  constructor() {
    this.myId = 'chef_' + Math.random().toString(36).slice(2, 8);
    this.myName = 'Chef ' + Math.floor(100 + Math.random() * 900);
    this.myColor = 0xe63946;

    // Online WebRTC P2P state
    this.peer = null;
    this.role = 'offline'; // 'offline' | 'host' | 'guest' | 'local_tab'
    this.roomCode = '';
    this.connections = new Map(); // peerId -> DataConnection (for host) or hostConn (for guest)

    // BroadcastChannel zero-network multi-tab sync
    this.bc = null;

    // Local 2-Player Co-op on same keyboard
    this.localCoopEnabled = false;

    // Event callbacks registered by main.js
    this.onRemoteChefUpdate = null; // (peerId, data) => void
    this.onRemoteChefLeave = null;  // (peerId) => void
    this.onWorldSync = null;        // (snapshot) => void  [Guest receives authoritative Hotel/Stations/Customers]
    this.onGuestAction = null;      // (peerId, action) => void [Host receives station/table/upgrade action from Guest]
    this.onChatMessage = null;      // (chatObj) => void [Real-time P2P text & quick-emote chat!]
    this.onStatusChange = null;     // (statusText, badgeCount) => void
    this.onToast = null;            // (msg) => void
  }

  getConnectedCount() {
    let count = 1 + (this.localCoopEnabled ? 1 : 0);
    count += this.connections.size;
    return count;
  }

  notifyStatus(text) {
    if (this.onStatusChange) {
      this.onStatusChange(text, this.getConnectedCount());
    }
  }

  // =========================================================================
  // MODE 1: WEBRTC P2P ONLINE ROOMS (Browser-to-Browser, Zero Custom Server)
  // =========================================================================
  hostOnlineRoom(chefName, accentColor) {
    this.disconnectAll();
    if (chefName) this.myName = chefName;
    if (accentColor) this.myColor = accentColor;

    this.roomCode = randomCode(5);
    const fullPeerId = ROOM_PREFIX + this.roomCode;
    this.notifyStatus(`Creating Room ${this.roomCode}...`);

    this.peer = new Peer(fullPeerId, { debug: 0 });

    this.peer.on('open', () => {
      this.role = 'host';
      this.notifyStatus(`Hosting Room: ${this.roomCode}`);
      this.onToast?.(`🌐 Hosting P2P Room: ${this.roomCode}`);
    });

    this.peer.on('connection', (conn) => {
      this.setupConnection(conn);
    });

    this.peer.on('error', (err) => {
      this.notifyStatus(`P2P Error: ${err.type || 'retry'}`);
    });

    return this.roomCode;
  }

  joinOnlineRoom(code, chefName, accentColor) {
    const cleanCode = (code || '').trim().toUpperCase();
    if (!cleanCode) return;

    this.disconnectAll();
    if (chefName) this.myName = chefName;
    if (accentColor) this.myColor = accentColor;

    this.roomCode = cleanCode;
    this.notifyStatus(`Joining ${cleanCode}...`);

    this.peer = new Peer({ debug: 0 });

    this.peer.on('open', () => {
      const conn = this.peer.connect(ROOM_PREFIX + cleanCode, { reliable: true });
      this.role = 'guest';
      this.setupConnection(conn);
    });

    this.peer.on('error', (err) => {
      this.role = 'offline';
      this.notifyStatus(`Could not join ${cleanCode} (${err.type})`);
      this.onToast?.(`❌ Room ${cleanCode} not found!`);
    });
  }

  setupConnection(conn) {
    conn.on('open', () => {
      this.connections.set(conn.peer, conn);
      this.notifyStatus(
        this.role === 'host'
          ? `Hosting ${this.roomCode} (${this.connections.size + 1} Chefs)`
          : `Connected to ${this.roomCode}!`
      );
      this.onToast?.(`👨‍🍳 Friend connected to kitchen!`);

      // Send initial greeting
      conn.send({
        type: 'hello',
        id: this.myId,
        name: this.myName,
        color: this.myColor
      });
    });

    conn.on('data', (msg) => {
      this.handleIncomingMessage(conn.peer, msg);
    });

    conn.on('close', () => {
      this.connections.delete(conn.peer);
      this.onRemoteChefLeave?.(conn.peer);
      this.notifyStatus(
        this.role === 'host'
          ? `Hosting ${this.roomCode} (${this.connections.size + 1} Chefs)`
          : 'Disconnected from Host'
      );
    });
  }

  // =========================================================================
  // MODE 2: ZERO-INTERNET MULTI-TAB P2P (BroadcastChannel API)
  // =========================================================================
  enableSameBrowserTabSync(chefName, accentColor, becomeHost = true) {
    this.disconnectAll();
    if (chefName) this.myName = chefName;
    if (accentColor) this.myColor = accentColor;

    if (typeof BroadcastChannel === 'undefined') {
      this.onToast?.('BroadcastChannel not supported in this browser');
      return;
    }

    this.bc = new BroadcastChannel('grand_chef_hotel_3d_lan_tabs');
    this.role = becomeHost ? 'host' : 'guest';
    this.roomCode = 'LOCAL-TABS';

    this.bc.onmessage = (ev) => {
      const msg = ev.data;
      if (!msg || msg.senderId === this.myId) return;
      this.handleIncomingMessage(msg.senderId, msg);
    };

    this.notifyStatus(`Multi-Tab Sync Active (${this.role.toUpperCase()})`);
    this.onToast?.(`⚡ Multi-Tab P2P Active! Open another tab to play together.`);
  }

  // =========================================================================
  // MODE 3: SAME-KEYBOARD 2-PLAYER CO-OP (Zero Network Needed!)
  // =========================================================================
  toggleLocalKeyboardCoop(enabled) {
    this.localCoopEnabled = enabled;
    this.notifyStatus(
      enabled
        ? '2-Player Split Keyboard Active!'
        : this.role === 'offline'
          ? 'Singleplayer Mode'
          : `Room ${this.roomCode}`
    );
    return this.localCoopEnabled;
  }

  // =========================================================================
  // MESSAGE ROUTING & BROADCASTING
  // =========================================================================
  sendPacket(payload) {
    const packet = { ...payload, senderId: this.myId };

    // Send over WebRTC DataChannels
    for (const conn of this.connections.values()) {
      if (conn.open) {
        try {
          conn.send(packet);
        } catch (_) {
          // ignore transient buffer issues
        }
      }
    }

    // Send over BroadcastChannel if enabled
    if (this.bc) {
      try {
        this.bc.postMessage(packet);
      } catch (_) {
        // ignore
      }
    }
  }

  handleIncomingMessage(peerKey, msg) {
    if (!msg || !msg.type) return;
    const remoteId = msg.senderId || peerKey;

    if (msg.type === 'chef_pose') {
      this.onRemoteChefUpdate?.(remoteId, msg);
      // If we are Host in a multi-guest WebRTC room, relay guest pose to other guests!
      if (this.role === 'host' && this.connections.size > 1) {
        for (const [otherPeer, conn] of this.connections.entries()) {
          if (otherPeer !== peerKey && conn.open) {
            conn.send(msg);
          }
        }
      }
    } else if (msg.type === 'world_sync' && this.role === 'guest') {
      this.onWorldSync?.(msg.snapshot);
    } else if (msg.type === 'guest_action' && this.role === 'host') {
      this.onGuestAction?.(remoteId, msg.action);
    } else if (msg.type === 'chat_msg') {
      this.onChatMessage?.({
        senderId: remoteId,
        name: msg.name || 'Chef',
        text: msg.text || '',
        color: msg.color || '#38bdf8',
        ts: msg.ts || Date.now()
      });
      // Relay chat from one guest to all other guests in multi-peer WebRTC rooms!
      if (this.role === 'host' && this.connections.size > 1) {
        for (const [otherPeer, conn] of this.connections.entries()) {
          if (otherPeer !== peerKey && conn.open) {
            conn.send(msg);
          }
        }
      }
    }
  }

  sendChatMessage(text, colorHex = '#fde68a') {
    const clean = (text || '').trim().slice(0, 160);
    if (!clean) return null;
    const payload = {
      type: 'chat_msg',
      name: this.myName,
      text: clean,
      color: colorHex,
      ts: Date.now()
    };
    this.sendPacket(payload);
    return {
      senderId: this.myId,
      name: this.myName,
      text: clean,
      color: colorHex,
      ts: payload.ts,
      isSelf: true
    };
  }

  disconnectAll() {
    for (const conn of this.connections.values()) {
      try {
        conn.close();
      } catch (_) {}
    }
    this.connections.clear();
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch (_) {}
      this.peer = null;
    }
    if (this.bc) {
      try {
        this.bc.close();
      } catch (_) {}
      this.bc = null;
    }
    this.role = 'offline';
    this.roomCode = '';
    this.notifyStatus(this.localCoopEnabled ? '2-Player Split Keyboard' : 'Solo / Ready for P2P');
  }
}
