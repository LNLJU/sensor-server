const http = require('http');
const express = require('express');
const { WebSocketServer } = require('ws');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

const PORT = process.env.PORT || 8080;
const HOST = '0.0.0.0';
const MAX_HISTORY = 100;

const latestByDeviceId = Object.create(null);
const historyByDeviceId = Object.create(null);

app.use(express.json());

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  next();
});

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'sensor-server is running',
    endpoints: {
      latest: 'GET /api/latest?deviceId=stm32-01',
      history: 'GET /api/history?deviceId=stm32-01&limit=50',
      report: 'POST /api/report',
      websocket: 'WS /ws'
    }
  });
});

app.get('/api/latest', (req, res) => {
  const { deviceId } = req.query;

  if (!deviceId) {
    return res.status(400).json({
      success: false,
      message: 'deviceId is required'
    });
  }

  const latest = latestByDeviceId[deviceId];

  if (!latest) {
    return res.status(404).json({
      success: false,
      message: 'no data for this deviceId'
    });
  }

  res.json(latest);
});

app.get('/api/history', (req, res) => {
  const { deviceId } = req.query;
  const requestedLimit = Number(req.query.limit);
  const limit = Number.isFinite(requestedLimit) && requestedLimit > 0
    ? Math.min(Math.floor(requestedLimit), MAX_HISTORY)
    : 50;

  if (!deviceId) {
    return res.status(400).json({
      success: false,
      message: 'deviceId is required'
    });
  }

  const history = historyByDeviceId[deviceId] || [];
  res.json(history.slice(0, limit));
});

app.post('/api/report', (req, res) => {
  const payload = normalizePayload(req.body);

  if (!payload.deviceId) {
    return res.status(400).json({
      success: false,
      message: 'deviceId is required'
    });
  }

  latestByDeviceId[payload.deviceId] = payload;

  if (!historyByDeviceId[payload.deviceId]) {
    historyByDeviceId[payload.deviceId] = [];
  }

  historyByDeviceId[payload.deviceId].unshift(payload);
  historyByDeviceId[payload.deviceId] = historyByDeviceId[payload.deviceId].slice(0, MAX_HISTORY);

  broadcast({
    type: 'latest',
    data: payload
  });

  res.json({
    success: true,
    message: 'ok'
  });
});

wss.on('connection', (socket) => {
  socket.send(JSON.stringify({
    type: 'connected',
    message: 'websocket connected'
  }));
});

function normalizePayload(body) {
  const source = body && typeof body === 'object' ? body : {};

  return {
    deviceId: toStringOrEmpty(source.deviceId),
    temp: source.temp ?? null,
    humidity: source.humidity ?? null,
    lux: source.lux ?? null,
    co2: source.co2 ?? null,
    pir: source.pir ?? false,
    online: source.online ?? true,
    updatedAt: source.updatedAt || formatNow()
  };
}

function toStringOrEmpty(value) {
  if (value === undefined || value === null) {
    return '';
  }

  return String(value).trim();
}

function formatNow() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

function broadcast(message) {
  const text = JSON.stringify(message);

  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(text);
    }
  });
}

server.listen(PORT, HOST, () => {
  console.log(`Server is running at http://${HOST}:${PORT}`);
});
