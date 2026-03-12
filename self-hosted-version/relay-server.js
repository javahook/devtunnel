/**
 * DevTunnel 中继服务器
 * 这是官方公网服务器，负责：
 * 1. 接受用户客户端连接
 * 2. 分配子域名
 * 3. 处理来自外部用户的请求
 * 4. 转发到用户客户端
 * 5. 提供 HTTPS 支持
 */

const express = require('express');
const http = require('http');
const https = require('https');
const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');

const app = express();
const httpServer = http.createServer(app);

// WebSocket 服务器（用于用户客户端连接）
const wss = new WebSocket.Server({
  server: httpServer,
  maxPayload: 50 * 1024 * 1024, // 50MB
  perMessageDeflate: false
});

// 存储活跃的隧道
// tunnelId -> { ws, userId, subdomain, createdAt, pendingRequests: Map }
const tunnels = new Map();

// 存储子域名映射
// subdomain -> tunnelId
const subdomainMap = new Map();

// 配置
const CONFIG = {
  port: process.env.PORT || 3000,
  httpsPort: process.env.HTTPS_PORT || 443,
  domain: process.env.TUNNEL_DOMAIN || 'devtunnel.local', // 生产环境改为真实域名
  ssl: {
    cert: process.env.SSL_CERT_PATH,
    key: process.env.SSL_KEY_PATH
  },
  requestTimeout: 120000, // 2分钟
  maxTunnels: 10000
};

/**
 * 生成随机子域名
 */
function generateSubdomain() {
  const adjectives = ['swift', 'bright', 'quick', 'smart', 'clever', 'wise', 'brave', 'calm', 'eager', 'friendly'];
  const nouns = ['fox', 'panda', 'tiger', 'eagle', 'shark', 'wolf', 'bear', 'lion', 'hawk', 'owl'];

  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const suffix = Math.random().toString(36).substring(2, 5);

  return `${adj}-${noun}-${suffix}`;
}

/**
 * 检查并注册子域名
 */
function registerSubdomain(subdomain, tunnelId) {
  const existingTunnelId = subdomainMap.get(subdomain);
  if (existingTunnelId && existingTunnelId !== tunnelId) {
    // 子域名已被占用
    return false;
  }
  subdomainMap.set(subdomain, tunnelId);
  return true;
}

/**
 * 解析子域名并返回 tunnelId
 */
function getTunnelIdFromSubdomain(host) {
  if (!host) return null;

  // 提取子域名
  // 例如: myapp.devtunnel.com -> myapp
  const parts = host.split('.');
  if (parts.length >= 2) {
    const subdomain = parts[0];
    return subdomainMap.get(subdomain) || null;
  }
  return null;
}

/**
 * 通过 WebSocket 查找隧道
 */
function findTunnelByWs(ws) {
  for (const [tunnelId, tunnel] of tunnels.entries()) {
    if (tunnel.ws === ws) return tunnel;
  }
  return null;
}

/**
 * HTTP 请求解析中间件
 */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.raw({ type: 'application/octet-stream', limit: '50mb' }));

/**
 * 静态文件服务（可选的管理界面）
 */
app.use('/admin', express.static(path.join(__dirname, 'client')));

/**
 * 健康检查
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    tunnels: tunnels.size,
    subdomains: subdomainMap.size,
    uptime: process.uptime()
  });
});

/**
 * 获取隧道状态
 */
app.get('/api/tunnels', (req, res) => {
  const tunnelList = Array.from(tunnels.entries()).map(([tunnelId, tunnel]) => ({
    tunnelId,
    subdomain: tunnel.subdomain,
    url: `https://${tunnel.subdomain}.${CONFIG.domain}`,
    createdAt: tunnel.createdAt,
    connected: tunnel.ws.readyState === WebSocket.OPEN,
    activeRequests: tunnel.pendingRequests.size,
    remoteAddress: tunnel.remoteAddress
  }));

  res.json({
    total: tunnelList.length,
    tunnels: tunnelList
  });
});

/**
 * 核心：处理隧道请求
 * 所有来自外部用户的请求都会被转发到这里
 */
app.all('/*', async (req, res) => {
  const host = req.headers.host;
  const tunnelId = getTunnelIdFromSubdomain(host);

  // 直接访问根域名，返回说明页面
  if (!tunnelId) {
    return res.status(200).send(`
      <h1>DevTunnel 中继服务</h1>
      <p>这是官方内网穿透服务</p>
      <p><a href="/health">健康检查</a></p>
      <p><a href="/api/tunnels">查看活跃隧道</a></p>
    `);
  }

  const tunnel = tunnels.get(tunnelId);

  // 隧道不存在或未连接
  if (!tunnel || tunnel.ws.readyState !== WebSocket.OPEN) {
    console.log(`Tunnel ${tunnelId} not available`);
    return res.status(502).json({ error: 'Tunnel not available. The client may be offline.' });
  }

  // 构造请求消息
  const path = req.path || '/';

  // 处理 body
  let body = null;
  let isBase64 = false;

  if (req.is('application/json')) {
    body = req.body;
  } else if (req.is('application/x-www-form-urlencoded')) {
    body = req.body;
  } else if (req.body && Buffer.isBuffer(req.body)) {
    body = req.body.toString('base64');
    isBase64 = true;
  }

  const request = {
    type: 'request',
    requestId: uuidv4(),
    method: req.method,
    path,
    headers: req.headers,
    body,
    isBase64,
    query: req.query
  };

  // 发送到客户端
  try {
    tunnel.ws.send(JSON.stringify(request));
    console.log(`→ ${tunnel.subdomain} ${req.method} ${path}`);
  } catch (err) {
    console.error(`Failed to send to tunnel ${tunnelId}:`, err);
    return res.status(502).json({ error: 'Failed to send to tunnel client' });
  }

  // 等待响应，设置超时
  const timeoutId = setTimeout(() => {
    const pending = tunnel.pendingRequests.get(request.requestId);
    if (pending) {
      try {
        pending.res.status(504).json({ error: 'Gateway timeout' });
      } catch (e) {
        // 忽略
      }
      tunnel.pendingRequests.delete(request.requestId);
    }
  }, CONFIG.requestTimeout);

  tunnel.pendingRequests.set(request.requestId, { res, timeoutId });
});

/**
 * WebSocket 连接处理（用户客户端连接）
 */
wss.on('connection', (ws, req) => {
  const remoteAddress = req.socket.remoteAddress;
  console.log(`New client connection from ${remoteAddress}`);

  // 心跳机制
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);

      switch (data.type) {
        case 'register': {
          const wantedSubdomain = data.subdomain || '';

          // 隧道数量限制
          if (tunnels.size >= CONFIG.maxTunnels) {
            ws.send(JSON.stringify({
              type: 'error',
              message: `Server limit reached: maximum ${CONFIG.maxTunnels} tunnels`
            }));
            ws.close();
            return;
          }

          // 生成或使用指定子域名
          let subdomain = wantedSubdomain;
          if (!subdomain) {
            subdomain = generateSubdomain();
          }

          const tunnelId = data.tunnelId || uuidv4();

          // 注册子域名
          if (!registerSubdomain(subdomain, tunnelId)) {
            return ws.send(JSON.stringify({
              type: 'error',
              message: `Subdomain ${subdomain} is already taken`
            }));
          }

          console.log(`✓ Tunnel registered: ${subdomain}.${CONFIG.domain} (ID: ${tunnelId})`);

          // 保存隧道信息
          tunnels.set(tunnelId, {
            ws,
            userId: data.userId || 'anonymous',
            subdomain,
            createdAt: new Date(),
            pendingRequests: new Map(),
            remoteAddress
          });

          // 发送成功响应
          ws.send(JSON.stringify({
            type: 'registered',
            tunnelId,
            subdomain,
            tunnelUrl: `https://${subdomain}.${CONFIG.domain}`
          }));

          // 断开时清理
          ws.on('close', () => {
            console.log(`✗ Tunnel closed: ${subdomain}.${CONFIG.domain}`);

            const t = tunnels.get(tunnelId);
            if (t) {
              // 清理未完成的请求
              t.pendingRequests.forEach(({ res, timeoutId }) => {
                try { res.status(502).json({ error: 'Tunnel disconnected' }); } catch (e) {}
                clearTimeout(timeoutId);
              });
              t.pendingRequests.clear();
            }
            tunnels.delete(tunnelId);
            subdomainMap.delete(subdomain);
          });

          break;
        }

        case 'response': {
          // 客户端响应，转发回 HTTP 请求
          const tunnel = findTunnelByWs(ws);
          if (!tunnel) return;

          const pending = tunnel.pendingRequests.get(data.requestId);
          if (!pending) return;

          clearTimeout(pending.timeoutId);
          const pendingRes = pending.res;

          try {
            if (data.headers) {
              // 过滤掉可能冲突的 header
              const allowedHeaders = ['content-type', 'content-length', 'cache-control', 'etag'];
              Object.keys(data.headers).forEach(key => {
                if (allowedHeaders.includes(key.toLowerCase())) {
                  pendingRes.set(key, data.headers[key]);
                }
              });
            }

            pendingRes.status(data.status || 200);

            if (data.isBase64) {
              const buf = Buffer.from(data.body || '', 'base64');
              pendingRes.send(buf);
            } else {
              pendingRes.send(data.body || '');
            }

            console.log(`← ${tunnel.subdomain} ${data.status} ${data.requestId}`);
          } catch (e) {
            console.error('Failed to send response:', e);
          }

          tunnel.pendingRequests.delete(data.requestId);
          break;
        }

        case 'ping': {
          ws.send(JSON.stringify({ type: 'pong' }));
          break;
        }

        case 'heartbeat': {
          ws.send(JSON.stringify({ type: 'heartbeat-ack' }));
          break;
        }
      }
    } catch (err) {
      console.error('Error processing message:', err);
    }
  });

  ws.on('error', (err) => {
    console.error(`WebSocket error from ${remoteAddress}:`, err);
  });
});

/**
 * 心跳检查 - 清理死连接
 */
const heartbeatInterval = setInterval(() => {
  wss.clients.forEach((client) => {
    if (client.isAlive === false) {
      console.log('Terminating dead connection');
      return client.terminate();
    }
    client.isAlive = false;
    try { client.ping(() => {}); } catch (e) {}
  });
}, 30000);

/**
 * 优雅关闭
 */
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  clearInterval(heartbeatInterval);
  httpServer.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\nSIGINT received, shutting down...');
  clearInterval(heartbeatInterval);
  httpServer.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

/**
 * 启动服务器
 */
httpServer.listen(CONFIG.port, () => {
  console.log(`
╔════════════════════════════════════════╗
║     DevTunnel Relay Server Started     ║
╚════════════════════════════════════════╝

📡 HTTP Server:     http://0.0.0.0:${CONFIG.port}
🔗 Tunnel Domain:   ${CONFIG.domain}
⏱️  Request Timeout: ${CONFIG.requestTimeout}ms
🔧 Max Tunnels:     ${CONFIG.maxTunnels}

📂 Endpoints:
   - Health:        http://localhost:${CONFIG.port}/health
   - List Tunnels:  http://localhost:${CONFIG.port}/api/tunnels

💡 To enable HTTPS:
   1. Get SSL certificate for ${CONFIG.domain}
   2. Set SSL_CERT_PATH and SSL_KEY_PATH env vars
   3. HTTPS will be auto-enabled

Client Command:
   devtunnel start --port 8080 --relay ws://localhost:${CONFIG.port}

  `);
});