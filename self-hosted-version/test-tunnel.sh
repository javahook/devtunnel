#!/bin/bash

# DevTunnel 本地测试脚本
# 用于测试中继服务器和 CLI 客户端

set -e

echo "🚀 DevTunnel 本地测试脚本"
echo "=============================="
echo ""

# 颜色输出
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 检查端口占用
PORT=3000
if lsof -Pi :$PORT -sTCP:LISTEN -t >/dev/null 2>&1 ; then
    echo -e "${YELLOW}⚠️  端口 $PORT 已被占用${NC}"
    echo "请先关闭占用该端口的进程，或修改脚本中的 PORT 变量"
    exit 1
fi

# 启动测试服务器（本地应用）
echo -e "${BLUE}[1/3]${NC} 启动测试本地服务 (端口 9999)..."
node -e "
const http = require('http');
const server = http.createServer((req, res) => {
  console.log('Received:', req.method, req.url);
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({
    message: 'Hello from DevTunnel!',
    time: new Date().toISOString(),
    path: req.url,
    method: req.method,
    headers: req.headers
  }));
});
server.listen(9999, () => {
  console.log('✓ Test server running on http://localhost:9999');
});
" &

TEST_SERVER_PID=$!
sleep 2

# 启动中继服务器
echo -e "${BLUE}[2/3]${NC} 启动中继服务器 (端口 $PORT)..."
PORT=$PORT node relay-server.js &
RELAY_PID=$!
sleep 3

# 启动 CLI 客户端
echo -e "${BLUE}[3/3]${NC} 启动 CLI 客户端，连接本地服务..."
echo ""

# 创建一个临时脚本来启动客户端
cat > /tmp/devtunnel-client.sh << 'EOF'
#!/bin/bash
PORT=8080 HOST=localhost SUBDOMAIN= DEV_RELAY=ws://localhost:3000

node cli-client.js --port 9999 --relay ws://localhost:3000 --subdomain test-tunnel
EOF

chmod +x /tmp/devtunnel-client.sh
/tmp/devtunnel-client.sh &
CLIENT_PID=$!

echo ""
echo -e "${GREEN}✓ 所有服务已启动！${NC}"
echo ""
echo "────────────────────────────────────────"
echo "  📡 中继服务器:  http://localhost:3000"
echo "  🎯 测试服务:    http://localhost:9999"
echo "  🔗 隧道地址:    查看 CLI 客户端输出"
echo "────────────────────────────────────────"
echo ""
echo "测试命令:"
echo "  curl http://test-tunnel.devtunnel.local:3000/api"
echo ""
echo "按 Ctrl+C 停止所有服务"
echo ""

# 等待用户中断
wait

# 清理
echo ""
echo -e "${YELLOW}正在停止所有服务...${NC}"
kill $TEST_SERVER_PID 2>/dev/null || true
kill $RELAY_PID 2>/dev/null || true
kill $CLIENT_PID 2>/dev/null || true
echo -e "${GREEN}✓ 已停止${NC}"