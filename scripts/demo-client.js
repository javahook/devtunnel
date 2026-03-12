const WebSocket = require('ws');
const http = require('http');

function fetchToken(serverHost, cb) {
  const url = `/api/token`;
  const opts = { host: serverHost, port: 3000, path: url, method: 'GET' };
  const req = http.request(opts, (res) => {
    let data = '';
    res.on('data', c => data += c);
    res.on('end', () => {
      if (res.statusCode === 200) {
        try { cb(null, JSON.parse(data).token); } catch (e) { cb(e); }
      } else cb(new Error('no token'));
    });
  });
  req.on('error', cb);
  req.end();
}

function doHttpRequest(tunnelId, cb) {
  const body = JSON.stringify({ hello: 'from-demo' });
  const opts = { host: 'localhost', port: 3000, path: `/tunnel/${tunnelId}/demo`, method: 'POST', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) } };
  const req = http.request(opts, (res) => {
    let data = '';
    res.on('data', c => data += c);
    res.on('end', () => cb(null, res.statusCode, res.headers, data));
  });
  req.on('error', cb);
  req.write(body);
  req.end();
}

async function main() {
  const serverHost = 'localhost';
  console.log('Demo: fetching token (if available)');
  fetchToken(serverHost, (err, token) => {
    if (err) console.log('No token endpoint or failed to fetch token; attempting connect without token');
    else console.log('Got token from server');

    const ws = new WebSocket('ws://localhost:3000');
    ws.on('open', () => {
      console.log('WS open — registering');
      const msg = { type: 'register' };
      if (token) msg.token = token;
      ws.send(JSON.stringify(msg));
    });

    ws.on('message', (m) => {
      try {
        const d = JSON.parse(m);
        if (d.type === 'registered') {
          console.log('Registered tunnel:', d.tunnelId);
          // perform an HTTP request that will be forwarded through the tunnel
          doHttpRequest(d.tunnelId, (err, status, headers, body) => {
            if (err) return console.error('HTTP request failed', err);
            console.log('HTTP request returned', status, body);
            ws.close();
            process.exit(0);
          });
        }

        if (d.type === 'request') {
          console.log('Client received proxied request', d.requestId, d.method, d.path);
          // echo back
          const res = { type: 'response', requestId: d.requestId, status: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ echoed: d.body }) };
          ws.send(JSON.stringify(res));
        }
      } catch (e) { console.error('Invalid message', e); }
    });

    ws.on('close', () => console.log('WS closed'));
    ws.on('error', (e) => console.error('WS error', e));
  });
}

main();
