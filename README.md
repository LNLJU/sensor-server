# sensor-server

一个最小可用的 Node.js 后端示例，配合当前 `FRONTEND_HANDOFF.md` 中约定的前端接口使用。

技术栈非常简单：

- `express`：提供 HTTP 接口
- `ws`：提供 WebSocket 实时推送
- 内存缓存：不使用数据库，只保存每个设备最近 100 条数据

适合先快速联调，再按需要继续扩展。

---

## 1. 功能说明

本服务提供以下能力：

- `GET /api/latest?deviceId=xxx`
  - 返回指定设备最新一条数据
- `GET /api/history?deviceId=xxx&limit=50`
  - 返回指定设备最近若干条历史数据
- `POST /api/report`
  - 设备或采集端上报最新传感器数据
- `WebSocket /ws`
  - 当收到新上报时，向所有已连接客户端广播最新数据

### 内存结构

服务内部维护两个内存对象：

- `latestByDeviceId`
- `historyByDeviceId`

每个设备只保留最近 `100` 条历史记录，服务重启后数据会清空。这正符合“最小可用、不使用数据库”的要求。

---

## 2. 接口数据格式

推荐上报和返回的数据格式如下：

```json
{
  "deviceId": "stm32-01",
  "temp": 25.6,
  "humidity": 61,
  "lux": 328,
  "co2": 612,
  "pir": true,
  "online": true,
  "updatedAt": "2026-04-05 16:20:30"
}
```

说明：

- `pir` 推荐传 `true / false`
- `online` 推荐传 `true / false`
- 如果 `updatedAt` 不传，后端会自动补当前时间

---

## 3. 本地启动方式

### 第一步：安装依赖

```bash
npm install
```

### 第二步：启动服务

```bash
npm start
```

启动后默认监听：

```text
http://0.0.0.0:8080
```

如果你的环境提供了 `PORT`，服务会自动监听 `process.env.PORT`，这也符合 Render Web Service 的部署要求。

---

## 4. 本地测试方式

下面给出最常见的测试流程。

### 4.1 先上报一条数据

可以用 PowerShell：

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:8080/api/report -ContentType "application/json" -Body '{"deviceId":"stm32-01","temp":25.6,"humidity":61,"lux":328,"co2":612,"pir":true,"online":true,"updatedAt":"2026-04-05 16:20:30"}'
```

也可以用 curl：

```bash
curl -X POST http://localhost:8080/api/report \
  -H "Content-Type: application/json" \
  -d '{"deviceId":"stm32-01","temp":25.6,"humidity":61,"lux":328,"co2":612,"pir":true,"online":true,"updatedAt":"2026-04-05 16:20:30"}'
```

成功后会返回：

```json
{
  "success": true,
  "message": "ok"
}
```

### 4.2 获取最新数据

浏览器打开：

```text
http://localhost:8080/api/latest?deviceId=stm32-01
```

或者命令行测试：

```bash
curl "http://localhost:8080/api/latest?deviceId=stm32-01"
```

### 4.3 获取历史数据

```bash
curl "http://localhost:8080/api/history?deviceId=stm32-01&limit=50"
```

### 4.4 测试 WebSocket

你可以在浏览器控制台执行：

```javascript
const ws = new WebSocket('ws://localhost:8080/ws');
ws.onopen = () => console.log('ws connected');
ws.onmessage = (event) => console.log('message:', event.data);
```

连接成功后，再次调用 `POST /api/report`，就能看到服务广播类似下面的数据：

```json
{
  "type": "latest",
  "data": {
    "deviceId": "stm32-01",
    "temp": 25.6,
    "humidity": 61,
    "lux": 328,
    "co2": 612,
    "pir": true,
    "online": true,
    "updatedAt": "2026-04-05 16:20:30"
  }
}
```

---

## 5. 前端对接方式

根据当前交接文档，你的前端配置可以这样填写：

```text
baseUrl = http://localhost:8080
wsUrl   = ws://localhost:8080/ws
deviceId = stm32-01
```

如果部署到 Render，把 `localhost:8080` 换成你的 Render 域名即可，例如：

```text
baseUrl = https://your-service-name.onrender.com
wsUrl   = wss://your-service-name.onrender.com/ws
```

注意：

- 页面通过 `GET /api/latest` 读取最新数据
- 历史页未来可接 `GET /api/history`
- WebSocket 消息格式为：

```json
{
  "type": "latest",
  "data": {
    "deviceId": "stm32-01"
  }
}
```

---

## 6. Render 部署步骤

### 6.1 把项目上传到 GitHub

先把当前项目推到你的 GitHub 仓库。

### 6.2 在 Render 创建 Web Service

在 Render 中：

1. 点击 `New +`
2. 选择 `Web Service`
3. 连接你的 GitHub 仓库
4. 选择本项目仓库

### 6.3 Render 配置建议

可使用下面的配置：

- **Environment**: `Node`
- **Build Command**:

```bash
npm install
```

- **Start Command**:

```bash
npm start
```

### 6.4 端口说明

本项目代码中已写好：

- 监听 `process.env.PORT || 8080`
- 绑定 `0.0.0.0`

所以可以直接部署到 Render，无需额外改代码。

### 6.5 部署完成后测试

假设你的 Render 地址是：

```text
https://your-service-name.onrender.com
```

你可以测试：

```text
GET https://your-service-name.onrender.com/api/latest?deviceId=stm32-01
GET https://your-service-name.onrender.com/api/history?deviceId=stm32-01&limit=50
POST https://your-service-name.onrender.com/api/report
WSS  wss://your-service-name.onrender.com/ws
```

前端配置也同步改为该地址即可。

---

## 7. 项目结构

```text
sensor-server/
  package.json
  server.js
  .gitignore
  README.md
  FRONTEND_HANDOFF.md
```

---

## 8. 后续可扩展方向

如果后面需要正式上线，可以再逐步增加：

- 数据库存储（MySQL / PostgreSQL / MongoDB）
- 鉴权
- 按设备分组的 WebSocket 推送
- 更严格的数据校验
- 日志系统

目前这个版本故意保持简单，方便快速联调，也适合初学者维护。
