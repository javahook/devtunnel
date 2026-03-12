# DevTunnel - 零配置内网穿透工具

> **让本地开发服务瞬间拥有公网访问** 🚀

无需任何配置、无需公网IP、无需域名。一键启动，即可让本地服务（localhost:port）拥有可分享的 HTTPS 公网地址。

## ✨ 核心特性

- ✅ **零配置** - 一条命令启动，无需安装、配置
- ✅ **自动子域名** - 自动分配易记子域名，也可自定义
- ✅ **HTTPS 默认** - 所有隧道自动支持 HTTPS
- ✅ **永久地址** - 重新启动保持相同的子域名
- ✅ **实时统计** - 请求量、带宽、运行时间等
- ✅ **自动重连** - 网络波动自动重连，不中断服务
- ✅ **跨平台** - Windows / macOS / Linux 全平台支持

## 🎯 适用场景

- **前端开发** - 微信/支付宝等第三方回调测试
- **Webhook 调试** - GitHub / Slack / Stripe 等
- **演示分享** - 给客户/团队演示本地项目
- **远程调试** - 随时访问本地运行的服务
- **API 联调** - 移动端 / 第三方访问本地 API

## 📦 快速开始

### 安装

```bash
# 全局安装 CLI 工具
npm install -g devtunnel-cli

# 或者直接下载二进制文件（无需 Node.js）
# 从 Releases 下载对应系统的可执行文件
```

### 使用

```bash
# 启动隧道（默认本地端口 8080）
devtunnel start

# 指定端口
devtunnel start --port 3000

# 自定义子域名（推荐）
devtunnel start --port 8080 --subdomain myapp

# 使用自定义中继服务器
devtunnel start --port 8080 --relay ws://your-relay.com
```

启动后会输出：

```
🔗 Tunnel URL:     https://swift-panda-x12.devtunnel.com
📍 Local Target:  localhost:8080
🏷️  Subdomain:    swift-panda-x12

You can now share this URL with anyone!
```

将 `https://swift-panda-x12.devtunnel.com` 分享给任何人，他们就能访问你本地的 `localhost:8080` 服务。

## 📚 命令选项

| 选项 | 说明 | 默认值 |
|------|------|--------|
| `-p, --port <port>` | 本地服务端口 | 8080 |
| `-h, --host <host>` | 本地服务地址 | localhost |
| `-s, --subdomain <name>` | 自定义子域名 | 自动生成 |
| `-r, --relay <url>` | 中继服务器地址 | 官方中继 |

### 示例

```bash
# Node.js 应用
devtunnel start --port 3000 --subdomain node-app

# Python Flask
devtunnel start --port 5000 --subdomain flask-demo

# 访问局域网服务
devtunnel start --port 8080 --host 192.168.1.100

# 多端口同时转发（开多个终端）
devtunnel start --port 8080 --subdomain web
devtunnel start --port 3000 --subdomain api
```

## 🏗️ 架构

```
┌─────────────────┐         WebSocket         ┌──────────────────┐
│  本地服务       │ ◄──────────────────────►  │  官方中继服务器   │
│  localhost:8080 │                             │  relay.devtunnel │
└─────────────────┘                             └────────┬─────────┘
                                                        │
                                                        │ HTTPS
                                                        │
                                                        ▼
                                                 ┌─────────────────┐
                                                 │  外部用户       │
                                                 │  任何人访问     │
                                                 └─────────────────┘
```

### 工作原理

1. **CLI 客户端**运行在你本地，通过 WebSocket 连接到官方中继服务器
2. **中继服务器**分配子域名（如 `swift-panda-x12.devtunnel.com`）
3. **外部用户**访问 `https://swift-panda-x12.devtunnel.com`
4. **中继服务器**将请求通过 WebSocket 转发到你的 CLI 客户端
5. **CLI 客户端**请求本地 `localhost:8080` 并返回响应

## 🔧 开发者模式

如果你有自己的服务器，可以自建中继服务：

### 启动中继服务器

```bash
git clone https://github.com/your-org/devtunnel
cd devtunnel
npm install
npm run relay    # 启动中继服务（默认端口 3000）
```

### 环境变量

```bash
# 中继服务器配置
PORT=3000                          # HTTP 端口
HTTPS_PORT=443                      # HTTPS 端口
TUNNEL_DOMAIN=devtunnel.com          # 隧道域名
SSL_CERT_PATH=/path/to/cert.pem      # SSL 证书路径
SSL_KEY_PATH=/path/to/key.pem        # SSL 密钥路径

# 自定义域名支持
# 1. 配置 CNAME: myapp.example.com → tunnel.devtunnel.com
# 2. 使用 --subdomain myapp
```

## 📊 功能对比

| 功能 | DevTunnel | ngrok | localtunnel |
|------|-----------|-------|-------------|
| 免费使用 | ✅ | ⚠️ 有限制 | ✅ |
| 自定义子域名 | ✅ | 💰 付费 | ✅ |
| HTTPS | ✅ | ✅ | ❌ |
| 自定义域名 | ⏳ 开发中 | ✅ | ❌ |
| 多隧道 | ✅ | ❌ 免费版 | ✅ |
| WebSocket | ✅ | ✅ | ✅ |
| SSH 端口转发 | ⏳ 开发中 | 💰 付费 | ❌ |
| 中文支持 | ✅ | ❌ | ❌ |

## 🛠️ 故障排查

### 端口占用

```bash
# 查看端口占用
lsof -i :8080  # macOS/Linux
netstat -ano | findstr :8080  # Windows

# 使用其他端口
devtunnel start --port 9000
```

### 连接失败

```bash
# 检查网络
ping devtunnel.com

# 使用自定义中继
devtunnel start --port 8080 --relay ws://backup-relay.com
```

### 本地服务无响应

确保本地服务正在运行：

```bash
# 测试本地服务
curl http://localhost:8080

# 指定正确的端口和主机
devtunnel start --port 8080 --host localhost
```

## 📝 项目计划

### v1.0 (当前)
- ✅ HTTP/HTTPS 隧道
- ✅ 自动子域名
- ✅ CLI 客户端
- ✅ 官方中继服务

### v1.1 (开发中)
- 🔄 自定义域名支持
- 🔄 基础认证
- 🔄 请求日志查看

### v2.0 (计划中)
- ⏳ SSH/TCP 端口转发
- ⏳ Web UI 管理界面
- ⏳ 团队协作
- ⏳ 高级分析（带宽、QPS）

## 🤝 贡献

欢迎贡献！请阅读 [CONTRIBUTING.md](CONTRIBUTING.md) 了解详情。

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE)

## 🔗 相关链接

- [官方网站](https://devtunnel.com)
- [GitHub 仓库](https://github.com/openclaw/devtunnel)
- [问题反馈](https://github.com/openclaw/devtunnel/issues)
- [使用文档](https://docs.devtunnel.com)

---

**Made with ❤️ by OpenClaw**