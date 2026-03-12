<div align="center">

# DevTunnel

**零配置内网穿透工具 - 让本地服务瞬间拥有公网访问** 🚀

[![NPM Version](https://img.shields.io/npm/v/devtunnel-cli.svg)](https://www.npmjs.com/package/devtunnel-cli)
[![License](https://img.shields.io/npm/l/devtunnel-cli.svg)](LICENSE)
[![GitHub Stars](https://img.shields.io/github/stars/openclaw/devtunnel.svg)](https://github.com/openclaw/devtunnel)

无需安装、无需配置、无需公网IP。一行命令，让你的本地服务拥有 HTTPS 公网地址。

</div>

---

## ✨ 为什么选择 DevTunnel？

| 特性 | DevTunnel | ngrok | localtunnel |
|------|-----------|-------|-------------|
| **价格** | ✅ 完全免费 | ⚠️ 免费版有限制 | ✅ 免费 |
| **自定义域名** | ✅ 支持 | 💰 付费 | ❌ 不支持 |
| **HTTPS** | ✅ 自动 | ✅ 支持 | ❌ 不支持 |
| **固定子域名** | ✅ 支持 | 💰 付费 | ✅ 支持 |
| **CDN** | ✅ Cloudflare | ❌ 无 | ❌ 无 |
| **中文支持** | ✅ 国人友好 | ❌ 无 | ❌ 无 |

---

## 🚀 快速开始

### 安装

```bash
# NPM 全局安装
npm install -g devtunnel-cli

# 验证安装
devtunnel --version
```

### 使用

```bash
# 启动隧道（默认端口 8080）
devtunnel start --port 8080

# 指定端口
devtunnel start --port 3000

# 自定义子域名（需要自己的域名托管在 Cloudflare）
devtunnel start --port 8080 --domain myapp.yourdomain.com
```

启动成功后会输出：

```
🔗 Tunnel URL:     https://abc123.trycloudflare.com
📍 Local Target:  localhost:8080
✨ Ready to share!
```

将这个 URL 分享给任何人，他们就能访问你本地的服务！

---

## 📚 使用场景

### 1. 微信/支付宝支付回调测试
```bash
devtunnel start --port 8080 --domain payment.yourdomain.com

# 回调地址: https://payment.yourdomain.com/wechat/callback
```

### 2. GitHub Webhook 调试
```bash
devtunnel start --port 9000 --domain webhook.yourdomain.com

# Webhook URL: https://webhook.yourdomain.com/webhook
```

### 3. 前端项目演示
```bash
# Vue/React 项目
npm run dev  # localhost:8080
devtunnel start --port 8080 --domain demo.yourdomain.com

# 分享给客户: https://demo.yourdomain.com
```

### 4. API 联调
```bash
devtunnel start --port 4000 --domain api.yourdomain.com

# 移动端调用: https://api.yourdomain.com/v1/users
```

---

## 🎯 核心特性

- ✅ **零配置** - 一条命令启动，无需注册
- ✅ **自动 HTTPS** - Cloudflare 自动提供 SSL
- ✅ **永久地址** - 使用自己的域名，每次重启都不变
- ✅ **零成本** - Cloudflare 免费隧道，无服务器费用
- ✅ **全球速度** - 利用 Cloudflare 全球 CDN 加速
- ✅ **DDoS 防护** - Cloudflare 免费保护
- ✅ **跨平台** - Windows / macOS / Linux 全支持
- ✅ **自动重连** - 网络波动自动重连

---

## 📖 两种使用方式

### 方式 1: 使用 Cloudflare 临时子域名 ⭐ 推荐

**零配置，开箱即用**

```bash
devtunnel start --port 8080
```

**优势**:
- ✅ 完全免费
- ✅ 无需注册
- ✅ 无需域名
- ✅ 临时测试

**限制**:
- ⚠️ URL 随机生成（如 `https://abc123.trycloudflare.com`）
- ⚠️ 每次启动 URL 不同

---

### 方式 2: 使用自己的域名

**永久固定地址，适合长期使用**

**前提条件**:
1. 拥有一个域名（[便宜域名推荐](#🔗-相关链接)）
2. 域名托管在 Cloudflare（免费）

**步骤**:
```bash
# 1. 登录 Cloudflare（首次）
devtunnel login

# 2. 启动隧道
devtunnel start --port 8080 --domain myapp.yourdomain.com

# 完成！访问 https://myapp.yourdomain.com
```

**优势**:
- ✅ URL 固定不变
- ✅ 自定义域名
- ✅ 随意分享

---

## 📚 命令详解

### 启动隧道

```bash
# 基本用法
devtunnel start --port 8080

# 使用自己的域名
devtunnel start --port 8080 --domain api.mydomain.com

# 指定本地主机
devtunnel start --port 8080 --host localhost
```

### 管理隧道

```bash
# 列出活跃隧道
devtunnel ls

# 查看隧道详情
devtunnel info <tunnel-id>

# 停止隧道
devtunnel stop <tunnel-id>

# 查看日志
devtunnel logs <tunnel-id>
```

### 配置文件

```bash
# 编辑配置文件
devtunnel config

# 验证配置
devtunnel validate
```

---

## 🆚 与竞品对比

### DevTunnel vs ngrok

| 功能 | DevTunnel | ngrok |
|------|-----------|-------|
| 免费自定义域名 | ✅ 支持 | ❌ 付费($8/月) |
| CDN 加速 | ✅ Cloudflare | ❌ 无 |
| DDoS 防护 | ✅ 免费 | ❌ 付费 |
| 请求数限制 | ✅ 无限制 | ⚠️ 有限制 |
| 中文文档 | ✅ 详细 | ❌ 英文 |

**DevTunnel = ngrok 的免费替代品！**

---

## 🔧 故障排查

### 登录失败

```bash
# 清除 token
devtunnel logout

# 重新登录
devtunnel login
```

### 连接失败

```bash
# 检查网络
ping cloudflare.com

# 查看日志
devtunnel logs
``### 本地服务无响应

```bash
# 测试本地服务
curl http://localhost:8080

# 确保端口正确
devtunnel start --port <正确端口>
```

---

## 📁 项目结构

```
devtunnel/
├── cli-client.js       # CLI 客户端
├── relay-server.js     # 中继服务器（自建版本）
├── demo-server.js      # 演示服务器
├── server/             # Web 服务端
├── client/             # Web 客户端
├── docs/               # 详细文档
└── examples/           # 使用示例
```

---

## 🌟 技术架构

### Cloudflare Tunnel 版本（推荐）

```
┌─────────────────┐     cloudflared    ┌──────────────────┐
│  本地服务       │ ───────────────────►│  Cloudflare      │
│  localhost:8080 │      (加密连接)     │  全球节点        │
└─────────────────┘                      └────────┬─────────┘
                                                 │
                                                 │ CDN + HTTPS
                                                 │
                                                 ▼
                                         ┌─────────────────┐
                                         │  外部用户       │
                                         │  任何地方访问   │
                                         └─────────────────┘
```

**优势**:
- ✅ 零服务器成本
- ✅ 全球加速
- ✅ 自动 HTTPS
- ✅ DDoS 防护

### 自建中继版本

需要你自己部署中继服务器，适合完全控制需求的场景。

详见文档：[README-CLOUDFLARE.md](README-CLOUDFLARE.md) | [P0-IMPLEMENTATION.md](P0-IMPLEMENTATION.md)

---

## 🔐 安全性

- ✅ TLS 1.3 加密
- ✅ Cloudflare 全球防护网络
- ✅ 自定义访问规则
- ✅ 速率限制和 WAF
- ✅ IP 黑名单/白名单

---

## 📚 更多文档

- [Cloudflare 版本详细文档](README-CLOUDFLARE.md)
- [快速入门指南](QUICKSTART.md)
- [设计文档](DESIGN-CLOUDFLARE.md)
- [实现说明](P0-IMPLEMENTATION.md)
- [运行和测试](RUN-AND-TEST.md)

---

## 🤝 贡献

欢迎贡献！请查看 [CONTRIBUTING.md](CONTRIBUTING.md)

---

## 📄 许可证

[MIT License](LICENSE) - 详见 LICENSE 文件

---

## 🔗 相关链接

### 官方资源
- [官方网站](https://devtunnel.com)（建设中）
- [GitHub 仓库](https://github.com/openclaw/devtunnel)
- [问题反馈](https://github.com/openclaw/devtunnel/issues)

### Cloudflare 相关
- [Cloudflare 官网](https://www.cloudflare.com)
- [Cloudflare 免费注册](https://dash.cloudflare.com/sign-up)
- [Cloudflare Tunnel 文档](https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/)

### 廉价域名推荐
- **Namecheap**: [.top / .xyz / .click](https://www.namecheap.com/) - $1-2/年
- **阿里云**: [.top / .xyz / .site](https://wanwang.aliyun.com/) - $5-10/年
- **Cloudflare Registrar**: 任意域名成本价转售 - 需要迁移

### 社区
- [GitHub Discussions](https://github.com/openclaw/devtunnel/discussions)
- [Discord](https://discord.gg/)（建设中）

---

## 💡 Roadmap

### v1.0 (当前)
- ✅ Cloudflare Tunnel 集成
- ✅ CLI 工具
- ✅ 自动 HTTPS

### v1.1 (开发中)
- 🔄 Web UI 管理界面
- 🔄 隧道监控面板
- 🔄 请求日志查看

### v2.0 (计划中)
- ⏳ 用户账户系统
- ⏳ 固定子域名保留
- ⏳ 团队协作
- ⏳ 高级分析

---

<div align="center">

**⭐ 如果觉得有用，请给我们一个 Star！**

Made with ❤️ by OpenClaw

</div>