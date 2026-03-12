/**
 * 微信支付 Webhook 回调示例
 *
 * 使用场景: 本地开发时需要测试微信支付回调
 *
 * 运行方式:
 *   1. node examples/wechat-pay-webhook.js
 *   2. devtunnel start --port 4000 --domain payment.yourdomain.com
 *   3. 在微信商户平台设置回调地址为: https://payment.yourdomain.com/wechat/callback
 */

const crypto = require('crypto');
const http = require('http');

// 模拟微信支付配置（实际使用时替换为真实配置）
const WECHAT_CONFIG = {
  appId: 'your_app_id',
  mchId: 'your_mch_id',
  apiKey: 'your_api_key'
};

const server = http.createServer(async (req, res) => {
  const url = req.url;
  const method = req.method;

  console.log(`${new Date().toISOString()} [${method}] ${url}`);

  // 处理 Webhook 回调
  if (url === '/wechat/callback' && method === 'POST') {
    try {
      // 获取请求体
      const body = await getRequestBody(req);
      console.log('\n📩 收到微信支付回调:');
      console.log('Headers:', JSON.stringify(req.headers, null, 2));
      console.log('Body:', body);

      // 验证签名（示例代码，实际使用需要调用微信支付 SDK）
      const signature = req.headers['wechatpay-signature'];
      const timestamp = req.headers['wechatpay-timestamp'];
      const nonce = req.headers['wechatpay-nonce'];

      console.log('\n🔐 签名信息:');
      console.log('Signature:', signature);
      console.log('Timestamp:', timestamp);
      console.log('Nonce:', nonce);

      // TODO: 验证签名
      // const isValid = verifyWechatPaySignature(signature, timestamp, nonce, body, WECHAT_CONFIG.apiKey);

      // 返回成功响应（微信支付要求返回 200 和特定格式）
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        code: 'SUCCESS',
        message: '成功'
      }));

      console.log('\n✅ 回调处理成功！');
      console.log('💡 提示: 实际项目中，这里应该：');
      console.log('   1. 验证签名');
      console.log('   2. 解密通知数据');
      console.log('   3. 更新订单状态');
      console.log('   4. 记录日志');

    } catch (err) {
      console.error('❌ 处理回调失败:', err);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        code: 'FAIL',
        message: '失败'
      }));
    }
    return;
  }

  // 其他路由
  if (url === '/' || url === '/api/status') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      message: '微信支付 Webhook 回调服务器',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      endpoints: [
        'POST /wechat/callback - 微信支付回调'
      ]
    }));
    return;
  }

  // 404
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({
    error: 'Not Found',
    path: url
  }));
});

/**
 * 获取请求体
 */
function getRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      resolve(body);
    });
  });
}

/**
 * 验证微信支付签名（示例）
 */
function verifyWechatPaySignature(signature, timestamp, nonce, body, apiKey) {
  // TODO: 实现实际签名验证逻辑
  // 参考微信支付文档: https://pay.weixin.qq.com/wiki/doc/apiv3/index.shtml

  const signStr = `${timestamp}\n${nonce}\n${body}\n`;
  const hmac = crypto.createHmac('sha256', apiKey);
  hmac.update(signStr);
  const expectedSignature = hmac.digest('base64');

  return signature === expectedSignature;
}

const PORT = 4000;

server.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║  💳 微信支付 Webhook 回调服务器        ║
╚════════════════════════════════════════╝

📍 Local URL:     http://localhost:${PORT}
🔔 Webhook URL:   /wechat/callback

╔════════════════════════════════════════╗
║  📋 使用步骤                          ║
╚════════════════════════════════════════╝

1️⃣  在另一个终端运行:
    devtunnel start --port ${PORT} --domain payment.yourdomain.com

2️⃣  复制得到的公网 URL:
    https://payment.yourdomain.com

3️⃣  在微信商户平台设置回调地址:
    https://payment.yourdomain.com/wechat/callback

4️⃣  测试支付，观察控制台输出

💡 提示:
   - 确保域名托管在 Cloudflare
   - 使用 devtunnel login 登录 Cloudflare
   - 实际项目中请使用微信支付官方 SDK

${colors.gray}Press Ctrl+C to stop${colors.reset}
  `);
});

// 优雅关闭
process.on('SIGINT', () => {
  console.log('\n\n👋 Shutting down webhook server...');
  server.close(() => {
    console.log('✅ Server stopped');
    process.exit(0);
  });
});