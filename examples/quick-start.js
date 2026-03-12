/**
 * 本地服务器示例 - 用于测试 DevTunnel
 *
 * 运行方式:
 *   node examples/quick-start.js
 *
 * 然后在另一个终端:
 *   devtunnel start --port 3000
 */

const http = require('http');

const server = http.createServer((req, res) => {
  const url = req.url;
  const method = req.method;

  console.log(`${new Date().toISOString()} [${method}] ${url}`);

  // 响应
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({
    message: 'Hello from DevTunnel!',
    timestamp: new Date().toISOString(),
    path: url,
    method: method,
    headers: req.headers,
    remoteAddress: req.socket.remoteAddress
  }));
});

const PORT = 3000;

server.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║  ✅ 本地服务已启动                     ║
╚════════════════════════════════════════╝

📍 Local URL:     http://localhost:${PORT}
🔹 HTTP Server is running on port ${PORT}

下一步:
1. 在另一个终端运行: devtunnel start --port ${PORT}
2. 复制得到的公网 URL
3. 分享给任何人，他们就能访问你的本地服务！

测试端点:
  GET  /                   - 返回欢迎信息
  GET  /api/status         - 状态信息
  GET  /api/health         - 健康检查
  POST /api/webhook        - Webhook 测试
  `);
});

// 优雅关闭
process.on('SIGINT', () => {
  console.log('\n\n👋 Shutting down server...');
  server.close(() => {
    console.log('✅ Server stopped');
    process.exit(0);
  });
});