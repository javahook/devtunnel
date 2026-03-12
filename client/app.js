(function(){
  const $ = id => document.getElementById(id);
  const logEl = $('log');
  const reqList = $('requests');
  let ws = null;
  let currentTunnelId = null;

  // Theme handling: default to light, allow toggle and persist in localStorage
  function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('theme-dark', isDark);
    const btn = $('themeToggle');
    if (btn) btn.textContent = isDark ? '切换为日间模式' : '切换为夜间模式';
    try { localStorage.setItem('devtunnel-theme', theme); } catch (e) {}
  }

  function initTheme() {
    let saved = 'light';
    try { saved = localStorage.getItem('devtunnel-theme') || 'light'; } catch (e) {}
    applyTheme(saved);
    const btn = $('themeToggle');
    if (btn) btn.onclick = () => applyTheme(document.documentElement.classList.contains('theme-dark') ? 'light' : 'dark');
  }

  // initialize theme immediately
  initTheme();

  function log(...args){
    const line = document.createElement('div');
    line.textContent = `[${new Date().toLocaleTimeString()}] ${args.join(' ')}`;
    line.className = 'log-line';
    logEl.appendChild(line);
    logEl.scrollTop = logEl.scrollHeight;
  }

  async function fetchToken(serverUrl){
    try{
      const url = serverUrl.replace(/^ws/, 'http') + '/api/token';
      const r = await fetch(url);
      if (!r.ok) throw new Error('no token');
      const j = await r.json();
      $('token').value = j.token;
      log('Fetched token from server');
    }catch(e){ log('Failed to fetch token:', e.message); }
  }

  async function loadConfig(){
    try{
      const r = await fetch('/api/config');
      if (r.ok){
        const cfg = await r.json();
        if (cfg.protectedPaths) $('configProtected').value = cfg.protectedPaths.join('\\n');
        else $('configProtected').value = '';
        if (cfg.publicPaths) $('configPublic').value = cfg.publicPaths.join('\\n');
        else $('configPublic').value = '';
        if (cfg.authToken) $('configAuthToken').value = '[已设置]';
        else $('configAuthToken').value = '未设置';
      }
    }catch(e){ log('Failed to load config:', e.message); }
  }

  async function saveConfig(){
    try{
      const token = $('token').value || null;
      const protectedText = $('configProtected').value || '';
      const publicText = $('configPublic').value || '';
      
      const protectedPaths = protectedText.split('\\n').map(s => s.trim()).filter(s => s);
      const publicPaths = publicText.split('\\n').map(s => s.trim()).filter(s => s);

      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['X-Auth-Token'] = token;

      const r = await fetch('/api/config', {
        method: 'POST',
        headers,
        body: JSON.stringify({ protectedPaths, publicPaths })
      });

      if (r.ok){
        const res = await r.json();
        log('配置已保存');
        $('configDialog').close();
      }else{
        const err = await r.json();
        log('保存失败:', err.error || '未知错误');
      }
    }catch(e){ log('保存配置错误:', e.message); }
  }

  function regenerateToken(){
    const newToken = crypto.randomUUID();
    $('configAuthToken').value = newToken;
    // 同时更新连接时的 token
    $('token').value = newToken;
    log('新 Token 已生成，请保存配置');
  }

  function addRequestCard(msg){
    const id = msg.requestId;
    const card = document.createElement('div');
    card.className = 'request-card';

    const meta = document.createElement('div');
    meta.className = 'request-meta';
    meta.innerHTML = `<div><span class="method">${msg.method}</span> <span class="path">${msg.path}</span></div><div class="muted">${new Date().toLocaleTimeString()}</div>`;
    card.appendChild(meta);

    const body = document.createElement('div');
    body.className = 'request-body';
    let bodyText = '';
    if (msg.isBase64) bodyText = '[base64 payload]\\n' + msg.body;
    else bodyText = JSON.stringify(msg.body, null, 2);
    body.textContent = bodyText;
    card.appendChild(body);

    const btnRow = document.createElement('div');
    btnRow.className = 'request-actions';

    const btn200 = document.createElement('button');
    btn200.className = 'btn primary';
    btn200.textContent = 'Respond 200 (echo)';
    btn200.onclick = () => {
      sendResponse(id, 200, {'content-type':'application/json'}, msg.isBase64 ? msg.body : JSON.stringify({ echoed: msg.body }));
      card.remove();
    };

    const proxyUrl = $('serverUrl').value.replace(/^ws/, 'http').replace(/:\\d+/, '');
    const btnProxy = document.createElement('button');
    btnProxy.className = 'btn';
    btnProxy.textContent = `Proxy → ${proxyUrl}`;
    btnProxy.onclick = async () => {
      try{
        let payload = null;
        if (msg.isBase64) payload = atob(msg.body);
        else payload = JSON.stringify(msg.body);
        const r = await fetch(proxyUrl + msg.path, { method: msg.method, body: payload, headers: msg.headers });
        const text = await r.text();
        const headers = {};
        r.headers.forEach((v,k)=>headers[k]=v);
        sendResponse(id, r.status, headers, text, false);
        card.remove();
      }catch(e){ log('Proxy failed', e.message); }
    };

    btnRow.appendChild(btn200);
    btnRow.appendChild(btnProxy);
    card.appendChild(btnRow);

    reqList.prepend(card);
  }

  function sendResponse(requestId, status, headers, body, isBase64=false){
    if (!ws || ws.readyState !== WebSocket.OPEN) return log('WS not open');
    const payload = { type: 'response', requestId, status, headers, body, isBase64 };
    ws.send(JSON.stringify(payload));
    log('Sent response for', requestId);
  }

  $('btnFetchToken').onclick = () => fetchToken($('serverUrl').value || 'http://localhost:3000');
  $('btnConfig').onclick = () => {
    loadConfig();
    $('configDialog').showModal();
  };
  $('btnCloseConfig').onclick = () => $('configDialog').close();
  $('btnSaveConfig').onclick = saveConfig;
  $('btnRegenerateToken').onclick = regenerateToken;

  $('btnConnect').onclick = () => {
    const url = $('serverUrl').value || 'ws://localhost:3000';
    const token = $('token').value || null;
    const tunnelId = $('tunnelId').value || null;
    const subdomain = $('subdomain').value || null;

    if (ws) try{ ws.close(); }catch(e){}
    ws = new WebSocket(url);
    ws.onopen = () => {
      $('status').textContent = '已连接，注册中...';
      const msg = { type: 'register', token };
      if (tunnelId) msg.tunnelId = tunnelId;
      if (subdomain) msg.subdomain = subdomain;
      ws.send(JSON.stringify(msg));
    };
    ws.onmessage = (ev) => {
      try{
        const data = JSON.parse(ev.data);
        if (data.type === 'registered'){
          currentTunnelId = data.tunnelId;
          $('status').textContent = '已注册';
          $('tunnelUrl').textContent = data.tunnelUrl;
          $('tunnelUrl').href = (location.protocol + '//' + location.host) + '/' + data.tunnelUrl;
          log('Registered tunnel', data.tunnelId);
        } else if (data.type === 'request'){
          log('Received request', data.requestId, data.method, data.path);
          addRequestCard(data);
        } else if (data.type === 'error'){
          log('Server error:', data.message);
        }
      }catch(e){ log('Invalid message', e.message); }
    };
    ws.onclose = () => { $('status').textContent = '已断开'; log('WS closed'); };
    ws.onerror = (e) => { log('WS error', e && e.message); };
  };
})();
