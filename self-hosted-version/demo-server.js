#!/usr/bin/env node

/**
 * 简单的测试服务器
 * 用于演示 DevTunnel 功能
 */

const http = require('http');
const path = require('path');

const PORT = process.env.PORT || 8080;

const server = http.createServer((req, res) => {
  const timestamp = new Date().toISOString();

  // 请求日志
  console.log(`[${timestamp}] ${req.method} ${req.url}`);
  console.log('Headers:', JSON.stringify(req.headers, null, 2));

  // 响应
  const response = {
    message: 'Hello from DevTunnel!',
    timestamp,
    path: req.url,
    method: req.method,
    headers: {
      host: req.headers.host,
      'user-agent': req.headers['user-agent'],
      'x-forwarded-for': req.headers['x-forwarded-for'] || req.headers['x-real-ip']
    },
    remoteAddress: req.socket.remoteAddress
  };

  res.writeHead(200, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*'
  });

  res.end(JSON.stringify(response, null, 2));
});

server.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║     Demo Server Started!              ║
╚════════════════════════════════════════╝

📍 Local URL:    http://localhost:${PORT}
📊 Endpoint:     http://localhost:${PORT}/api
⏱️  Started at:   ${new Date().toISOString()}

This server returns JSON data about incoming requests.
Use devtunnel to expose it to the public!

Test command:
  curl http://localhost:${PORT}/api

  `);
});

process.on('SIGINT', () => {
  console.log('\n✗ Demo server stopped');
  server.close();
  process.exit(0);
});