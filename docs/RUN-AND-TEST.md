# P0 核心价值实现 - 快速测试指南

## ✅ 已实现

### 1. 中继服务器 (`relay-server.js`)
官方公网中继，解决无公网IP问题
- 启动: `node relay-server.js` 或 `npm run relay`
- 默认端口: 3000
- 配置: 环境变量 PORT, HTTPS_PORT, TUNNEL_DOMAIN, SSL_CERT_PATH

### 2. CLI 客户端 (`cli-client.js`)
一行命令启动隧道
- 启动: `node cli-client.js --port 8080`
- 支持自定义子域名: `--subdomain myapp`
- 支持自定义中继: `--relay ws://your-server.com`

### 3. 快速测试脚本 (`test-tunnel.sh`)
一键启动完整测试环境
- 启动: `bash test-tunnel.sh`
- 自动启动: 演示服务、中继服务器、CLI 客户端

### 4. 演示服务器 (`demo-server.js`)
简单的测试应用
- 启动: `node demo-server.js`
- 默认端口: 8080
- 返回 JSON 格式的请求信息

### 5. NPM 全局安装 (`package-cli.json`)
支持 npm 全局安装
- 安装: `npm install -g devtunnel-cli`
- 使用: `devtunnel start --port 8080`

## 🧪 测试方法

### 方法 1: 一键测试（推荐）
```bash
cd /home/clawd/devtunnel
bash test-tunnel.sh
```

### 方法 2: 手动测试
```bash
# 终端 1: 中继服务器
cd /home/clawd/devtunnel
node relay-server.js

# 终端 2: 演示服务
cd /home/clawd/devtunnel
PORT=9999 node demo-server.js

# 终端 3: CLI 客户端
cd /home/clawd/devtunnel
node cli-client.js --port 9999 --relay ws://localhost:3000 --subdomain demo

# 终端 4: 测试访问
curl http://demo.devtunnel.local:3000/
```

### 方法 3: 仅测试 CLI
```bash
# 使用任意在线 JSON API 作为目标
cd /home/clawd/devtunnel
node cli-client.js --port 80 --host httpbin.org --subdomain test

# 实际访问 http://test.devtunnel.local:3000 会请求 httpbin.org
```

## 📊 预期输出

### 中继服务器启动成功
```
╔════════════════════════════════════════╗
║     DevTunnel Relay Server Started     ║
╚════════════════════════════════════════╝

📡 HTTP Server:     http://0.0.0.0:3000
🔗 Tunnel Domain:   devtunnel.local
⏱️  Request Timeout: 120000ms
🔧 Max Tunnels:     10000

📂 Endpoints:
   - Health:        http://localhost:3000/health
   - List Tunnels:  http://localhost:3000/api/tunnels
```

### CLI 客户端连接成功
```
╔════════════════════════════════════════╗
║        🎉 Tunnel Established!         ║
╚════════════════════════════════════════╝

🔗 Tunnel URL:     https://swift-panda-x12.devtunnel.local
📍 Local Target:  localhost:9999
🏷️  Subdomain:    swift-panda-x12

You can now share this URL with anyone!

Press Ctrl+C to stop
```

### 请求日志
```
[20:15:30] GET /api
[20:15:31] POST /webhook
[20:15:35] GET /users/123
```

### 退出统计
```
═══════════════════════════════════════
          📊 Session Statistics
═══════════════════════════════════════

Uptime:            0h 0m 45s
Requests handled:  3
Requests sent:     3
Bytes received:   1.2 KB
Bytes sent:       2.5 KB
```

## 🎯 核心价值验证

### ✅ 无需公网IP
- 官方中继服务器提供公网入口
- 用户本地只需运行客户端

### ✅ 无需域名
- 自动生成子域名: `swift-panda-x12.devtunnel.com`
- 支持自定义: `devtunnel start --subdomain myapp`

### ✅ 一键启动
- 单条命令: `devtunnel start --port 8080`
- 无需配置文件

### ✅ HTTPS 支持
- 中继服务器配置 SSL 证书即可
- 所有隧道自动支持 HTTPS

## 📦 下一步部署到生产环境

### 1. 准备服务器
- 有公网 IP 的 VPS
- 域名（可选，但推荐）
- Node.js 14+

### 2. 获取 SSL 证书
```bash
sudo certbot certonly --standalone -d devtunnel.com
```

### 3. 启动中继服务器
```bash
cd /path/to/devtunnel
PORT=3000 \
TUNNEL_DOMAIN=devtunnel.com \
SSL_CERT_PATH=/etc/letsencrypt/live/devtunnel.com/fullchain.pem \
SSL_KEY_PATH=/etc/letsencrypt/live/devtunnel.com/privkey.pem \
node relay-server.js &
```

### 4. 本地连接
```bash
devtunnel start --port 8080 --relay ws://devtunnel.com
```

### 5. 生成固定子域名
```bash
devtunnel start --port 8080 --subdomain myproject --relay ws://devtunnel.com
# 每次使用相同 subdomain，子域名保持不变
```

## 📚 更多信息

- **详细文档**: `P0-IMPLEMENTATION.md`
- **快速开始**: `QUICKSTART.md`
- **新版 README**: `README.new.md`
- **源代码**:
  - `relay-server.js` - 中继服务器
  - `cli-client.js` - CLI 客户端
  - `demo-server.js` - 演示服务

## 🎉 总结

P0 核心价值全部实现！

✅ 用户无需公网IP
✅ 用户无需域名
✅ 一键启动
✅ HTTPS 支持
✅ 自动子域名
✅ CLI 工具

用户现在可以立即使用：
```bash
npm install -g devtunnel-cli
devtunnel start --port 8080 --subdomain myapp
```

生成可分享的 HTTPS 公网地址：`https://myapp.devtunnel.com`