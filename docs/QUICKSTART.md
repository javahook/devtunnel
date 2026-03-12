# DevTunnel 快速使用指南

## 🚀 5秒上手

```bash
# 1. 全局安装
npm install -g devtunnel-cli

# 2. 本地启动你的应用
node app.js  # 假设运行在 localhost:8080

# 3. 开启隧道（新开终端）
devtunnel start --port 8080 --subdomain myapp

# 4. 完成！分享 https://myapp.devtunnel.com 给别人
```

## 📦 三种安装方式

### 方式 1: NPM 全局安装（推荐）

```bash
npm install -g devtunnel-cli
devtunnel start --port 8080
```

### 方式 2: 本地运行（无需安装）

```bash
git clone https://github.com/openclaw/devtunnel.git
cd devtunnel
npm install

# 使用本地 CLI
node cli-client.js --port 8080
```

### 方式 3: 下载可执行文件（无需 Node.js）

从 [GitHub Releases](https://github.com/openclaw/devtunnel/releases) 下载对应平台的二进制文件：

- Windows: `devtunnel.exe`
- macOS: `devtunnel-mac`
- Linux: `devtunnel-linux`

```bash
# 直接运行
./devtunnel start --port 8080
```

## 💡 常见使用场景

### 1. 微信支付回调测试

```bash
# 本地服务
node payment-server.js  # 运行在 localhost:3000

# 开启隧道
devtunnel start --port 3000 --subdomain payment-test

# 微信支付回调地址设为:
# https://payment-test.devtunnel.com/wechat/callback
```

### 2. GitHub Webhook 测试

```bash
# 本地 Webhook 处理服务
node webhook-server.js  # localhost:9000

# 开启隧道
devtunnel start --port 9000 --subdomain github-webhook

# GitHub 设置 Webhook URL:
# https://github-webhook.devtunnel.com/webhook
```

### 3. 前端项目演示

```bash
# Vue/React 项目
npm run dev  # localhost:8080

# 开启隧道
devtunnel start --port 8080 --subdomain my-project

# 分享给客户:
# https://my-project.devtunnel.com
```

### 4. API 联调（移动端 / 第三方）

```bash
# 后端 API 服务
node api-server.js  # localhost:4000

# 开启隧道
devtunnel start --port 4000 --subdomain api-dev

# 移动端/第三方调用:
# https://api-dev.devtunnel.com/v1/users
```

## 🎨 自定义选项

### 指定端口和主机

```bash
# 自定义端口
devtunnel start --port 9000

# 访问局域网服务
devtunnel start --port 8080 --host 192.168.1.100

# 完整示例
devtunnel start --port 9999 --host localhost --subdomain demo
```

### 自定义子域名（推荐）

```bash
# 简短好记的子域名
devtunnel start --port 8080 --subdomain myapp
# 输出: https://myapp.devtunnel.com

# 项目名称
devtunnel start --port 8080 --subdomain vue-admin
# 输出: https://vue-admin.devtunnel.com

# 个人标识
devtunnel start --port 8080 --subdomain john-project
# 输出: https://john-project.devtunnel.com
```

### 使用自定义中继服务器

```bash
# 如果你有自己的服务器
devtunnel start --port 8080 --relay ws://your-relay.com
```

## 🧪 本地测试

如果你想测试 DevTunnel 功能（不使用官方中继）：

```bash
# 启动完整测试环境
bash test-tunnel.sh

# 或手动启动：

# 终端 1: 中继服务器
npm run relay

# 终端 2: 演示服务
node demo-server.js

# 终端 3: CLI 客户端
node cli-client.js --port 8080 --relay ws://localhost:3000 --subdomain demo

# 测试访问
curl http://demo.devtunnel.local:3000/
```

## 📊 请求示例

访问 `https://myapp.devtunnel.com/api` 收到的响应：

```json
{
  "message": "Hello from DevTunnel!",
  "timestamp": "2024-02-19T12:00:00.000Z",
  "path": "/api",
  "method": "GET",
  "headers": {
    "host": "myapp.devtunnel.com",
    "user-agent": "Mozilla/5.0...",
    "x-forwarded-for": "123.45.67.89"
  },
  "remoteAddress": "123.45.67.89"
}
```

## 🔍 查看日志

CLI 客户端会实时显示所有请求：

```
[20:15:30] GET /api
[20:15:31] POST /webhook
[20:15:35] GET /users/123
```

退出时显示统计信息：

```
═══════════════════════════════════════
          📊 Session Statistics
═══════════════════════════════════════

Uptime:            1h 23m 45s
Requests handled:  1,234
Requests sent:     1,234
Bytes received:   5.2 MB
Bytes sent:       10.5 MB
```

## 🛠️ 故障排查

### 端口被占用

```bash
# macOS/Linux
lsof -i :8080
kill -9 <PID>

# Windows
netstat -ano | findstr :8080
taskkill /PID <PID> /F
```

### 连接失败

```bash
# 检查网络
ping devtunnel.com

# 使用备用中继
devtunnel start --port 8080 --relay ws://backup-relay.com
```

### 本地服务无响应

```bash
# 测试本地服务
curl http://localhost:8080

# 确保端口正确
devtunnel start --port <正确的端口>
```

---

**有问题？** 打开 [GitHub Issue](https://github.com/openclaw/devtunnel/issues)