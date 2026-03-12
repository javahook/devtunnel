const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');
const { LicenseManager, LICENSE_MODES } = require('./license');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server, maxPayload: 10 * 1024 * 1024, perMessageDeflate: false });

// 存储活跃的隧道连接
const tunnels = new Map();

// 初始化许可证管理器
const licenseManager = new LicenseManager();

// 加载配置
let config = {
  port: 3000,
  authToken: null,
  protectedPaths: [],
  publicPaths: [],
  autoFetchToken: true,
  proxyTarget: 'http://localhost:8080',
  requestTimeout: 30000
};

// 加载配置文件
const configPath = path.join(__dirname, '../config.json');
function loadConfig() {
  try {
    if (fs.existsSync(configPath)) {
      const data = fs.readFileSync(configPath, 'utf8');
      config = { ...config, ...JSON.parse(data) };
      console.log('✓ 配置加载成功');
    }
  } catch (err) {
    console.error('✗ 配置加载失败:', err.message);
  }
}

// 保存配置文件
function saveConfig(newConfig) {
  try {
    config = { ...config, ...newConfig };
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
    console.log('✓ 配置已保存');
    return true;
  } catch (err) {
    console.error('✗ 配置保存失败:', err.message);
    return false;
  }
}

// 启动时加载配置
loadConfig();

// 优先使用环境变量
let authToken = process.env.TUNNEL_AUTH_TOKEN || config.authToken;
const REQUEST_TIMEOUT_MS = parseInt(process.env.REQUEST_TIMEOUT_MS || config.requestTimeout.toString(), 10);

// 中间件：解析常见 body
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
// 用于 application/octet-stream 等二进制负载
app.use(express.raw({ type: 'application/octet-stream', limit: '10mb' }));

// 检查页面权限的辅助函数
function checkPathPermission(path) {
  // 公开路径 - 放行
  for (const publicPath of config.publicPaths) {
    if (path.startsWith(publicPath)) {
      return { allowed: true, reason: 'public' };
    }
  }

  // 受保护的路径 - 需要认证
  for (const protectedPath of config.protectedPaths) {
    if (path.startsWith(protectedPath)) {
      if (authToken) {
        return { allowed: true, requiresAuth: true, reason: 'protected-with-token' };
      } else {
        return { allowed: false, reason: 'protected-no-token' };
      }
    }
  }

  // 默认 - 放行
  return { allowed: true, reason: 'default' };
}

// 中间件：处理隧道请求的代理
// 提供静态客户端 UI
app.use(express.static(path.join(__dirname, '../client')));

// ============ 许可证相关 API ============

// 获取许可证信息
app.get('/api/license', (req, res) => {
  res.json(licenseManager.getLicenseInfo());
});

// 激活许可证
app.post('/api/license/activate', (req, res) => {
  const { licenseKey } = req.body;

  if (!licenseKey) {
    return res.status(400).json({ error: 'License key required' });
  }

  try {
    licenseManager.saveLicense(licenseKey);
    res.json({ success: true, license: licenseManager.getLicenseInfo() });
    console.log('✓ 许可证激活成功:', licenseManager.getLicenseMode());
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 生成试用许可证（调试用）
app.post('/api/license/trial', (req, res) => {
  try {
    const trialKey = LicenseManager.generateTrialLicense();
    res.json({ licenseKey: trialKey, mode: 'trial' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============ 配置管理 API ============

app.get('/api/config', (req, res) => {
  // 不返回敏感信息
  res.json({
    port: config.port,
    authToken: authToken ? '****' : null,
    protectedPaths: config.protectedPaths,
    publicPaths: config.publicPaths,
    proxyTarget: config.proxyTarget,
    requestTimeout: config.requestTimeout,
    licenseMode: licenseManager.getLicenseMode()
  });
});

app.post('/api/config', (req, res) => {
  const { authenticated, ...updateData } = req.body;

  // 许可证检查：只有专业版才能修改配置
  if (!licenseManager.hasFeature('config')) {
    return res.status(403).json({ 
      error: 'Configuration changes require Pro license',
      currentMode: licenseManager.getLicenseMode() 
    });
  }

  // 简单的验证：如果设置了 authToken，更新时需要提供当前 token
  if (authToken) {
    const providedToken = req.headers['x-auth-token'];
    if (!providedToken || providedToken !== authToken) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  }

  // 验证 protectedPaths 和 publicPaths 格式
  if (updateData.protectedPaths && !Array.isArray(updateData.protectedPaths)) {
    return res.status(400).json({ error: 'protectedPaths must be an array' });
  }

  if (updateData.publicPaths && !Array.isArray(updateData.publicPaths)) {
    return res.status(400).json({ error: 'publicPaths must be an array' });
  }

  // 移除 null/undefined 值
  Object.keys(updateData).forEach(key => {
    if (updateData[key] === null || updateData[key] === undefined) {
      delete updateData[key];
    }
  });

  if (saveConfig(updateData)) {
    // 更新运行时配置
    if (updateData.requestTimeout) {
      config.requestTimeout = updateData.requestTimeout;
    }
    if (updateData.proxyTarget) {
      config.proxyTarget = updateData.proxyTarget;
    }
    if (updateData.protectedPaths) {
      config.protectedPaths = updateData.protectedPaths;
    }
    if (updateData.publicPaths) {
      config.publicPaths = updateData.publicPaths;
    }

    res.json({ success: true, config: { ...config, authToken: authToken ? '****' : null } });
  } else {
    res.status(500).json({ error: 'Failed to save config' });
  }
});

// 提供临时 token 读取接口（仅当未通过 ENV 指定 token 时开放）
app.get('/api/token', (req, res) => {
  if (process.env.TUNNEL_AUTH_TOKEN) return res.status(404).json({ error: 'not available' });
  return res.json({ token: authToken });
});

// ============ 隧道请求处理 ============

app.use('/tunnel/:tunnelId', (req, res) => {
  const tunnelId = req.params.tunnelId;
  const tunnel = tunnels.get(tunnelId);

  if (!tunnel || tunnel.ws.readyState !== WebSocket.OPEN) {
    return res.status(502).json({ error: 'Tunnel not available' });
  }

  // 许可证检查：请求配额
  const licenseCheck = licenseManager.canProcessRequest();
  if (!licenseCheck.allowed) {
    return res.status(429).json({
      error: licenseCheck.reason,
      mode: licenseCheck.mode,
      used: licenseCheck.used,
      limit: licenseCheck.limit
    });
  }

  // 构造请求消息（保留 querystring）
  const path = (req.originalUrl || '').replace(`/tunnel/${tunnelId}`, '') || '/';

  // 权限检查
  const permission = checkPathPermission(path);
  if (!permission.allowed) {
    return res.status(403).json({ error: 'Access denied - path requires authentication' });
  }

  // 处理 body：支持 JSON、urlencoded 和 二进制 (base64 编码)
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
    isBase64
  };

  // 发送到客户端（捕获可能的错误）
  try {
    tunnel.ws.send(JSON.stringify(request));
  } catch (err) {
    return res.status(502).json({ error: 'Failed to send to tunnel client' });
  }

  // 等待响应：保存 res 与超时处理
  const timeoutId = setTimeout(() => {
    const pending = tunnel.pendingRequests.get(request.requestId);
    if (pending) {
      try {
        pending.res.status(504).json({ error: 'Upstream tunnel timeout' });
      } catch (e) {
        // ignore
      }
      tunnel.pendingRequests.delete(request.requestId);
    }
  }, REQUEST_TIMEOUT_MS);

  tunnel.pendingRequests.set(request.requestId, { res, timeoutId });
});

// WebSocket 连接处理
wss.on('connection', (ws, req) => {
  console.log('New WebSocket connection');

  // heartbeat
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);

      switch (data.type) {
        case 'register': {
          // 许可证检查：隧道数量限制
          const activeTunnelCount = tunnels.size;
          const tunnelCheck = licenseManager.canCreateTunnel(activeTunnelCount);
          if (!tunnelCheck.allowed) {
            ws.send(JSON.stringify({ 
              type: 'error', 
              message: tunnelCheck.reason,
              current: tunnelCheck.current,
              limit: tunnelCheck.limit,
              mode: tunnelCheck.mode
            }));
            try { ws.close(); } catch (e) { }
            return;
          }

          // 注册新隧道
          const tunnelId = data.tunnelId || uuidv4();
          const subdomain = data.subdomain || '';

          // 基本鉴权（如果配置了 AUTH_TOKEN 则必须匹配）
          if (authToken && data.token !== authToken) {
            ws.send(JSON.stringify({ type: 'error', message: 'auth failed' }));
            try { ws.close(); } catch (e) { }
            return;
          }

          console.log(`Registering tunnel: ${subdomain || tunnelId}`);

          tunnels.set(tunnelId, {
            ws,
            pendingRequests: new Map(),
            subdomain,
            createdAt: new Date()
          });

          ws.send(JSON.stringify({
            type: 'registered',
            tunnelId,
            tunnelUrl: `${req.headers.host}/tunnel/${tunnelId}`,
            licenseInfo: licenseManager.getLicenseInfo()
          }));

          ws.on('close', () => {
            console.log(`Tunnel closed: ${tunnelId}`);
            const t = tunnels.get(tunnelId);
            if (t) {
              // 清理未完成的请求
              t.pendingRequests.forEach(({ res, timeoutId }) => {
                try { res.status(502).json({ error: 'Tunnel disconnected' }); } catch (e) { }
                clearTimeout(timeoutId);
              });
              t.pendingRequests.clear();
            }
            tunnels.delete(tunnelId);
          });

          break;
        }

        case 'response': {
          // 客户端响应
          const tunnel = findTunnelByWs(ws);
          if (tunnel) {
            const pending = tunnel.pendingRequests.get(data.requestId);
            if (pending) {
              clearTimeout(pending.timeoutId);
              const pendingRes = pending.res;
              try {
                if (data.headers) pendingRes.set(data.headers);
                pendingRes.status(data.status || 200);
                if (data.isBase64) {
                  const buf = Buffer.from(data.body || '', 'base64');
                  pendingRes.send(buf);
                } else {
                  pendingRes.send(data.body);
                }
              } catch (e) {
                // ignore send errors
              }
              tunnel.pendingRequests.delete(data.requestId);
            }
          }
          break;
        }

        case 'ping':
          ws.send(JSON.stringify({ type: 'pong' }));
          break;
      }
    } catch (err) {
      console.error('Error processing message:', err);
    }
  });
});

// heartbeat interval - 清理死连接
const heartbeatInterval = setInterval(() => {
  wss.clients.forEach((client) => {
    if (client.isAlive === false) return client.terminate();
    client.isAlive = false;
    try { client.ping(() => {}); } catch (e) { }
  });
}, 30000);

process.on('exit', () => clearInterval(heartbeatInterval));

// 辅助函数：通过 WebSocket 查找隧道
function findTunnelByWs(ws) {
  for (const [tunnelId, tunnel] of tunnels.entries()) {
    if (tunnel.ws === ws) return tunnel;
  }
  return null;
}

// 状态查询 API
app.get('/api/status', (req, res) => {
  const status = Array.from(tunnels.entries()).map(([tunnelId, tunnel]) => ({
    tunnelId,
    subdomain: tunnel.subdomain,
    createdAt: tunnel.createdAt,
    connected: tunnel.ws.readyState === WebSocket.OPEN,
    activeRequests: tunnel.pendingRequests.size
  }));

  res.json({
    total: status.length,
    tunnels: status,
    license: licenseManager.getLicenseInfo()
  });
});

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

const PORT = process.env.PORT || config.port;
server.listen(PORT, () => {
  console.log('🚀 DevTunnel Server running on port', PORT);
  console.log('📍 Tunnel URL base:', `http://localhost:${PORT}/tunnel/<tunnelId>`);

  const licenseInfo = licenseManager.getLicenseInfo();
  console.log('📄 License Mode:', licenseInfo.mode.toUpperCase());
  console.log('📊 Limits:', {
    maxTunnels: licenseInfo.limits.maxTunnels === Infinity ? 'Unlimited' : licenseInfo.limits.maxTunnels,
    maxDailyRequests: licenseInfo.limits.maxDailyRequests === Infinity ? 'Unlimited' : licenseInfo.limits.maxDailyRequests,
    feature: licenseInfo.limits.feature.join(', ')
  });

  if (authToken) {
    console.log('🔐 Auth Token:', authToken);
  } else {
    console.log('⚠️  警告: 未设置 Auth Token，任何人都可以注册隧道！');
  }

  if (config.protectedPaths.length > 0) {
    console.log('🔒 受保护的路径:', config.protectedPaths.join(', '));
  }

  if (config.publicPaths.length > 0) {
    console.log('🌐 公开的路径:', config.publicPaths.join(', '));
  }
});
