#!/usr/bin/env node

/**
 * DevTunnel CLI 客户端
 *
 * 用法:
 *   devtunnel start --port 8080
 *   devtunnel start --port 3000 --subdomain myapp
 *   devtunnel start --port 8080 --relay ws://relay.devtunnel.com
 *
 * 功能:
 * - 连接官方中继服务器
 * - 自动分配子域名
 * - 转发本地端口流量
 * - 自动重连
 * - 显示实时统计
 */

const WebSocket = require('ws');
const http = require('http');
const https = require('https');
const { v4: uuidv4 } = require('uuid');
const readline = require('readline');
const os = require('os');

// 配置
const CONFIG = {
  relayUrl: 'ws://localhost:3000', // 官方中继地址
  tunnelDomain: 'devtunnel.local',  // 官方域名
  targetPort: 8080,
  targetHost: 'localhost',
  subdomain: null,
  retryDelay: 2000,
  maxRetries: Infinity
};

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m',
  red: '\x1b[31m'
};

function log(type, ...args) {
  const timestamp = new Date().toLocaleTimeString();
  const color =
    type === 'info' ? colors.blue :
    type === 'success' ? colors.green :
    type === 'warn' ? colors.yellow :
    type === 'error' ? colors.red : colors.reset;

  process.stdout.write(`${color}[${timestamp}]${colors.reset} ${args.join(' ')}\n`);
}

/**
 * 解析命令行参数
 */
function parseArgs() {
  const args = process.argv.slice(2);

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--port' || arg === '-p') {
      CONFIG.targetPort = parseInt(args[++i], 10);
    } else if (arg === '--host' || arg === '-h') {
      CONFIG.targetHost = args[++i];
    } else if (arg === '--subdomain' || arg === '-s') {
      CONFIG.subdomain = args[++i];
    } else if (arg === '--relay' || arg === '-r') {
      CONFIG.relayUrl = args[++i];
    } else if (arg === '--help' || arg === '-h' && i === 0) {
      printHelp();
      process.exit(0);
    }
  }

  // 验证
  if (isNaN(CONFIG.targetPort) || CONFIG.targetPort < 1 || CONFIG.targetPort > 65535) {
    log('error', 'Invalid port number');
    process.exit(1);
  }
}

/**
 * 打印帮助信息
 */
function printHelp() {
  console.log(`
DevTunnel CLI - 内网穿透工具

用法:
  devtunnel start [options]

选项:
  -p, --port <port>        本地端口 (默认: 8080)
  -h, --host <host>        本地主机 (默认: localhost)
  -s, --subdomain <name>   自定义子域名
  -r, --relay <url>        中继服务器地址 (默认: ws://localhost:3000)
  --help                   显示此信息

示例:
  devtunnel start --port 8080
  devtunnel start --port 3000 --subdomain myapp
  devtunnel start --port 8080 --relay ws://relay.devtunnel.com

  `);
}

/**
 * 检查本地服务是否可用
 */
function checkLocalService(port, host) {
  return new Promise((resolve) => {
    const req = http.get(`http://${host}:${port}/`, (res) => {
      resolve(true);
    });

    req.on('error', (err) => {
      // 不报错，继续连接
      // resolve(false);
      resolve(true);
    });

    req.setTimeout(1000, () => {
      req.destroy();
      resolve(true);
    });
  });
}

/**
 * 转发请求到本地服务
 */
async function forwardToLocal(method, path, headers, body, res) {
  const options = {
    hostname: CONFIG.targetHost,
    port: CONFIG.targetPort,
    path,
    method,
    headers: { ...headers, host: `${CONFIG.targetHost}:${CONFIG.targetPort}` }
  };

  const proto = (options.port === 443) ? https : http;

  const req = proto.request(options, (localRes) => {
    // 转发响应头
    Object.keys(localRes.headers).forEach(key => {
      // 过滤一些不应该转发的头
      if (
!['transfer-encoding', 'connection', 'keep-alive'].includes(key.toLowerCase())
) {
        res.setHeader(key, localRes.headers[key]);
      }
    });

    res.writeHead(localRes.statusCode);

    // 转发响应体
    localRes.pipe(res);
  });

  req.on('error', (err) => {
    log('error', `Failed to forward to local: ${err.message}`);
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Failed to forward to local service' }));
    }
  });

  if (body) {
    req.write(body);
  }

  req.end();
}

/**
 * 主隧道类
 */
class TunnelClient {
  constructor() {
    this.ws = null;
    this.tunnelId = null;
    this.subdomain = null;
    this.tunnelUrl = null;
    this.reconnectAttempts = 0;
    this.isShuttingDown = false;
    this.stats = {
      requestsReceived: 0,
      requestsSent: 0,
      bytesReceived: 0,
      bytesSent: 0,
      uptime: Date.now()
    };
  }

  /**
   * 连接中继服务器
   */
  connect() {
    log('info', `Connecting to relay: ${CONFIG.relayUrl}`);

    this.ws = new WebSocket(CONFIG.relayUrl);

    this.ws.on('open', () => {
      this.reconnectAttempts = 0;
      this.register();
    });

    this.ws.on('message', (data) => {
      this.handleMessage(data);
    });

    this.ws.on('close', (code, reason) => {
      this.handleDisconnect();
    });

    this.ws.on('error', (err) => {
      log('error', `WebSocket error: ${err.message}`);
    });
  }

  /**
   * 注册隧道
   */
  register() {
    const msg = {
      type: 'register',
      tunnelId: this.tunnelId || uuidv4(),
      subdomain: CONFIG.subdomain,
      userId: os.userInfo().username
    };

    this.ws.send(JSON.stringify(msg));
    log('info', 'Registering tunnel...');
  }

  /**
   * 处理消息
   */
  handleMessage(data) {
    try {
      const msg = JSON.parse(data);

      switch (msg.type) {
        case 'registered': {
          this.tunnelId = msg.tunnelId;
          this.subdomain = msg.subdomain;
          this.tunnelUrl = msg.tunnelUrl;

          this.printSuccessBanner();
          this.startHeartbeat();
          break;
        }

        case 'request': {
          this.handleRequest(msg);
          break;
        }

        case 'error': {
          log('error', msg.message);
          break;
        }

        case 'pong':
        case 'heartbeat-ack': {
          // 心跳响应
          break;
        }

        default: {
          log('warn', `Unknown message type: ${msg.type}`);
        }
      }
    } catch (err) {
      log('error', `Failed to parse message: ${err.message}`);
    }
  }

  /**
   * 处理请求
   */
  handleRequest(msg) {
    this.stats.requestsReceived++;

    log('info', `${colors.cyan}${msg.method}${colors.reset} ${msg.path}`);

    // 转发到本地服务
    forwardToLocal(msg.method, msg.path, msg.headers, msg.body, {
      writeHead: (status, headers) => {
        const responseMsg = {
          type: 'response',
          requestId: msg.requestId,
          status,
          headers: headers || {}
        };
        this.ws.send(JSON.stringify(responseMsg));
      },
      end: (body) => {
        const isBase64 = Buffer.isBuffer(body);
        const responseMsg = {
          type: 'response',
          requestId: msg.requestId,
          body: isBase64 ? body.toString('base64') : body,
          isBase64
        };
        this.ws.send(JSON.stringify(responseMsg));
        this.stats.requestsSent++;
      },
      setHeader: () => {}
    });
  }

  /**
   * 处理断开
   */
  handleDisconnect() {
    log('warn', 'Disconnected from relay');

    if (this.isShuttingDown) {
      log('info', 'Shutting down...');
      return;
    }

    this.reconnectAttempts++;

    if (this.reconnectAttempts > CONFIG.maxRetries) {
      log('error', 'Max reconnection attempts reached');
      process.exit(1);
    }

    const delay = Math.min(CONFIG.retryDelay * this.reconnectAttempts, 30000);
    log('info', `Reconnecting in ${delay / 1000}s... (attempt ${this.reconnectAttempts})`);

    setTimeout(() => {
      this.connect();
    }, delay);
  }

  /**
   * 启动心跳
   */
  startHeartbeat() {
    const heartbeatInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'heartbeat' }));
      }
    }, 30000);

    this.heartbeatInterval = heartbeatInterval;
  }

  /**
   * 打印成功横幅
   */
  printSuccessBanner() {
    console.log(`\n${colors.green}
╔════════════════════════════════════════╗
║        🎉 Tunnel Established!         ║
╚════════════════════════════════════════╝${colors.reset}\n`);

    console.log(`${colors.cyan}🔗 Tunnel URL:${colors.reset}     ${this.tunnelUrl}`);
    console.log(`${colors.cyan}📍 Local Target:${colors.reset}  ${CONFIG.targetHost}:${CONFIG.targetPort}`);
    console.log(`${colors.cyan}🏷️  Subdomain:${colors.reset}    ${this.subdomain}`);

    console.log(`\n${colors.green}You can now share this URL with anyone!${colors.reset}\n`);

    console.log(`${colors.gray}Press Ctrl+C to stop${colors.reset}\n`);
  }

  /**
   * 关闭
   */
  close() {
    this.isShuttingDown = true;

    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    if (this.ws) {
      this.ws.close();
    }

    this.printStats();
  }

  /**
   * 打印统计信息
   */
  printStats() {
    const uptime = Date.now() - this.stats.uptime;
    const uptimeSec = Math.floor(uptime / 1000);
    const uptimeMin = Math.floor(uptimeSec / 60);
    const uptimeHr = Math.floor(uptimeMin / 60);

    console.log(`\n${colors.blue}
═══════════════════════════════════════
          📊 Session Statistics
═══════════════════════════════════════
${colors.reset}`);

    console.log(`${colors.cyan}Uptime:${colors.reset}         ${uptimeHr}h ${uptimeMin % 60}m ${uptimeSec % 60}s`);
    console.log(`${colors.cyan}Requests handled:${colors.reset} ${this.stats.requestsReceived}`);
    console.log(`${colors.cyan}Requests sent:${colors.reset}     ${this.stats.requestsSent}`);
    console.log(`${colors.cyan}Bytes received:${colors.reset}   ${this.formatBytes(this.stats.bytesReceived)}`);
    console.log(`${colors.cyan}Bytes sent:${colors.reset}       ${this.formatBytes(this.stats.bytesSent)}\n`);
  }

  /**
   * 格式化字节数
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }
}

/**
 * 主函数
 */
async function main() {
  console.log(`${colors.cyan}
   ____  _          ____ _                    _
  |  _ \\| |        / ___| |__  _   _ _ __   __| | __ _ _ __
  | |_) | |       | |   | '_ \\| | | | '_ \\ / _\` |/ _\` | '__|
  |  __/| |___    | |___| | | | |_| | | | | (_| | (_| | |
  |_|   |_____|    \\____|_| |_|\\__,_|_| |_|\\__,_|\\__,_|_|

${colors.reset}`);

  parseArgs();

  log('info', `Checking local service at ${CONFIG.targetHost}:${CONFIG.targetPort}...`);

  await checkLocalService(CONFIG.targetPort, CONFIG.targetHost);

  log('info', 'Starting tunnel client...');

  const tunnel = new TunnelClient();
  tunnel.connect();

  // 处理 Ctrl+C
  process.on('SIGINT', () => {
    log('warn', '\nReceived SIGINT, shutting down...');
    tunnel.close();
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    log('warn', '\nReceived SIGTERM, shutting down...');
    tunnel.close();
    process.exit(0);
  });

  // 保持运行
  process.stdin.resume();
}

// 运行
main().catch(err => {
  log('error', err.message);
  process.exit(1);
});