const WebSocket = require('ws');
const http = require('http');

// Create HTTP server
const server = http.createServer();

// Create WebSocket server
const wss = new WebSocket.Server({ server });

// Store connected peers
const peers = new Map();

wss.on('connection', (ws) => {
    let peerId = null;

    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);

            switch (data.type) {
                case 'register':
                    peerId = data.peerId;
                    peers.set(peerId, {
                        ws: ws,
                        id: peerId,
                        timestamp: new Date()
                    });
                    console.log(`✓ Peer registered: ${peerId}`);
                    ws.send(JSON.stringify({
                        type: 'registered',
                        peerId: peerId
                    }));
                    break;

                case 'offer':
                case 'answer':
                case 'ice-candidate':
                    const targetPeer = peers.get(data.to);
                    if (targetPeer) {
                        targetPeer.ws.send(JSON.stringify({
                            type: data.type,
                            from: peerId,
                            data: data.data
                        }));
                        console.log(`✓ Message relayed: ${peerId} -> ${data.to}`);
                    }
                    break;

                case 'peers-list':
                    const peerList = Array.from(peers.values()).map(p => ({
                        id: p.id,
                        timestamp: p.timestamp
                    }));
                    ws.send(JSON.stringify({
                        type: 'peer-list',
                        peers: peerList
                    }));
                    break;
            }
        } catch (error) {
            console.error('Error handling message:', error);
        }
    });

    ws.on('close', () => {
        if (peerId) {
            peers.delete(peerId);
            console.log(`✗ Peer disconnected: ${peerId}`);
        }
    });

    ws.on('error', (error) => {
        console.error('WebSocket error:', error);
    });
});

// Yahan maine tumhara port 2284 add kar diya hai jo tumhari photo mein tha
const PORT = process.env.SERVER_PORT || process.env.PORT || 2284;
server.listen(PORT, () => {
    console.log(`🔥 Phoenix Signaling Server running on port ${PORT}`);
});
