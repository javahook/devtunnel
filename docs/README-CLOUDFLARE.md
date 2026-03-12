# DevTunnel - 基于 Cloudflare Tunnel 的内网穿透工具

> **让本地开发服务瞬间拥有公网访问** 🚀
>
> 利用 Cloudflare 免费隧道服务，无需自己搭建服务器。

## ✨ 核心特性

- ✅ **零成本** - 使用 Cloudflare 免版税隧道
- ✅ **零配置** - 一条命令启动
- ✅ **自动 HTTPS** - Cloudflare 自动提供 SSL
- ✅ **自定义域名** - 使用你自己的域名
- ✅ **跨平台** - Windows / macOS / Linux 全平台支持
- ✅ **自动更新** - 自动更新 cloudflared
- ✅ **速率限制** - 内置访问控制

## 🎯 两种使用方式

### 方式 1: 使用你自己的域名（推荐）

**要求**：
- 拥有一个域名（可在 50元 以内的便宜域名）
- 域名托管在 Cloudflare（免费）

**步骤**：
```bash
# 1. 安装
npm install -g devtunnel

# 2. 登录 Cloudflare（首次）
devtunnel login

# 3. 启动隧道
devtunnel start --port 8080 --domain myapp.yourdomain.com

# 完成！访问 https://myapp.yourdomain.com 即可
```

### 方式 2: 使用 Cloudflare 免费子域名

Cloudflare 提供 `*.trycloudflare.com` 免费子域名（临时URL，每次启动不同）

```bash
# 启动隧道
devtunnel start --port 8080

# 输出：临时 URL
# https://abc123.trycloudflare.com
```

## 📦 快速开始

### 1. 准备域名（推荐）

在 [Cloudflare](https://dash.cloudflare.com) 注册账号并添加域名：
- 廉价域名推荐：
  - Namecheap: .top / .xyz / .click 等（$1-2/年）
  - Aliyun: .top / .xyz / .site 等（$5-10/年）
  - GoDaddy / Name.com（$10+/年）

### 2. 安装

```bash
# 全局安装
npm install -g devtunnel

# 验证安装
devtunnel --version
```

### 3. 登录

```bash
devtunnel login

# 会打开浏览器，你登录 Cloudflare 账号授权
# 授权后，会在 `~/.devtunnel/` 保存 token
```

### 4. 启动隧道

```bash
# 使用自己的域名
devtunnel start --port 8080 --domain myapp.yourdomain.com

# 使用临时子域名
devtunnel start --port 8080

# 指定本地主机
devtunnel start --port 8080--host localhost
```

### 5. 访问

打开浏览器访问你配置的域名即可！

## 📚 命令详解

### 登录和认证

```bash
# 登录 Cloudflare（保存 token）
devtunnel login

# 退出登录
devtunnel logout

# 查看当前账号信息
devtunnel whoami

# 列出配置的域名
devtunnel list-domains
```

### 启动隧道

```bash
# 基本用法
devtunnel start --port 8080

# 指定域名
devtunnel start --port 8080 --domain api.mydomain.com

# 指定本地主机
devtunnel start --port 8080 --host localhost

# 指定协议（默认 http）
devtunnel start --port 8080 --protocol http

# 设置请求超时（秒）
devtunnel start --port 8080 --timeout 300

# 设置访问限制（仅允许本地 IP）
devtunnel start --port 8080 --access-control local

# 设置速率限制（每秒请求数）
devtunnel start --port 8080 --rate-limit 100
```

### 管理隧道

```bash
# 列出活跃的隧道
devtunnel ls

# 查看隧道详细信息
devtunnel info <tunnel-id>

# 停止指定的隧道
devtunnel stop <tunnel-id>

# 停止所有隧道
devtunnel stop-all

# 查看隧道日志
devtunnel logs <tunnel-id>

# 导出配置
devtunnel export
```

### 配置文件

```bash
# 编辑配置文件
devtunnel config

# 生成配置文件模板
devtunnel init

# 验证配置
devtunnel validate
```

## 📄 配置文件

配置文件位置：`~/.devtunnel/config.json`

```json
{
  "cloudflare": {
    "accountId": "your-account-id",
    "apiToken": "your-api-token"
  },
  "tunnels": [
    {
      "name": "myapp",
      "localPort": 8080,
      "localHost": "localhost",
      "domain": "myapp.yourdomain.com",
      "protocol": "http",
      "timeout": 300,
      "accessControl": "public",
      "rateLimit": 100
    }
  ],
  "preferences": {
    "autoUpdate": true,
    "logLevel": "info"
  }
}
```

## 🔧 高级功能

### 访问控制

```bash
# 仅允许本地网络访问
devtunnel start --port 8080 --access-control local

# 仅允许特定 IP
devtunnel start --port 8080 --access-control ip:1.2.3.4

# 需要验证码
devtunnel start --port 8080 --access-control captcha

# 仅允许登录用户
devtunnel start --port 8080 --access-control authenticated
```

### 速率限制

```bash
# 每秒限制 100 个请求
devtunnel start --port 8080 --rate-limit 100

# 防止 DDoS
devtunnel start --port 8080 --rate-limit 10 --burst 20
```

### 多端口

配置多个隧道（编辑配置文件）：

```json
{
  "tunnels": [
    { "name": "web", "localPort": 8080, "domain": "web.yourdomain.com" },
    { "name": "api", "localPort": 3000, "domain": "api.yourdomain.com" },
    { "name": "db", "localPort": 5432, "domain": "db.yourdomain.com" }
  ]
}

# 启动所有隧道
devtunnel start-all

# 启动特定隧道
devtunnel start web
```

### 环境变量

```bash
# Cloudflare API Token（替代 devtunnel login）
export CLOUDFLARE_API_TOKEN=your-token

# 默认域名
export DEVTUNNEL_DOMAIN=default.yourdomain.com

# 默认端口
export DEVTUNNEL_PORT=8080
```

## 🎨 使用场景

### 1. 微信支付回调测试

```bash
devtunnel start --port 8080 --domain payment.yourdomain.com

# 微信支付回调地址: https://payment.yourdomain.com/wechat/callback
```

### 2. GitHub Webhook

```bash
devtunnel start --port 9000 --domain webhook.yourdomain.com

# GitHub Webhook URL: https://webhook.yourdomain.com/webhook
```

### 3. 前端项目演示

```bash
devtunnel start --port 8080 --domain demo.yourdomain.com

# 分享给客户: https://demo.yourdomain.com
```

### 4. API 联调

```bash
devtunnel start --port 4000 --domain api.yourdomain.com

# 移动端调用: https://api.yourdomain.com/v1/users
```

## 🆚 对比

| 功能 | DevTunnel (Cloudflare) | ngrok | localtunnel |
|------|------------------------|-------|-------------|
| 价格 | ✅ 完全免费 | ⚠️ 免费版有限制 | ✅ 免费 |
| 自定义域名 | ✅ 支持 | 💰 付费 | ❌ 不支持 |
| HTTPS | ✅ 自动 | ✅ 支持 | ❌ 不支持 |
| 请求限制 | ✅ 无限制（免费） | ⚠️ 有限制 | ✅ 无限制 |
| 账户体系 | ✅ Cloudflare 账号 | ✅ ngrok 账号 | ❌ 无 |
| 安全性 | ✅ Cloudflare 防护 | ⚠️ 基础 | ⚠️ 基础 |
| CDN | ✅ Cloudflare CDN | ❌ 无 | ❌ 无 |
| DDoS 防护 | ✅ 免费 | ❌ 付费 | ❌ 无 |

## 🛠️ 故障排查

### 登录失败

```bash
# 清除 token
devtunnel logout

# 重新登录
devtunnel login
```

### 隧道启动失败

```bash
# 检查 cloudflared 是否正确安装
devtunnel health

# 手动更新 cloudflared
devtunnel update
```

### 域名无法解析

1. 确认域名已添加到 Cloudflare
2. 确认 DNS 已生效（可能需要几分钟）
3. 检查 Cloudflare 账号权限

### 本地服务无响应

```bash
# 测试本地服务
curl http://localhost:8080

# 检查端口和主机配置
devtunnel start --port <正确端口> --host <正确主机>
```

## 📦 技术架构

```
┌─────────────────┐         cloudflared         ┌──────────────────┐
│  本地服务       │ ──────────────────────────►  │  Cloudflare      │
│  localhost:8080 │      (加密连接)             │  隧道网络        │
└─────────────────┘                              └────────┬─────────┘
                                                         │
                                                         │ CDN + 防护
                                                         │
                                                         ▼
                                                 ┌─────────────────┐
                                                 │  外部用户       │
                                                 │  互联网访问     │
                                                 └─────────────────┘
```

### 组件说明

1. **CLI 客户端** (`cli.js`)
   - 命令行交互
   - 配置管理
   - 云端通信

2. **cloudflared 代理**
   - Cloudflare 官方服务
   - 自动安装和更新
   - 处理隧道连接

3. **Cloudflare 管理API**
   - 创建和配置隧道
   - 设置域名和 DNS
   - 管理访问规则

## 🔐 安全性

- ✅ TLS 1.3 加密
- ✅ Cloudflare 全球防护网络
- ✅ 自定义访问规则
- ✅ 速率限制和 WAF
- ✅ IP 黑名单/白名单

## 📝 开发路线

### v1.0 (当前)
- ✅ 基本隧道功能
- ✅ CLI 工具
- ✅ 配置文件管理
- 🔄 Cloudflare API 集成

### v1.1 (计划中)
- 🔄 Web UI 管理界面
- 🔄 隧道监控面板
- 🔄 访问日志查看

### v2.0 (计划中)
- ⏳ 团队协作
- ⏳ 隧道分享
- ⏳ 高级访问控制

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE)

## 🔗 相关链接

- [Cloudflare Tunnel 文档](https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/)
- [cloudflared GitHub](https://github.com/cloudflare/cloudflared)
- [Cloudflare 免费计划](https://www.cloudflare.com/plans/)

---

**Made with ❤️ by OpenClaw**