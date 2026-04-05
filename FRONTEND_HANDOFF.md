# FRONTEND_HANDOFF

## 一、项目概况

- 这是一个 `uni-app + Vue 3 + Vite CLI` 前端项目。
- 当前已有 3 个页面：
  - `pages/index/index`：首页仪表盘
  - `pages/settings/index`：服务器配置页
  - `pages/history/index`：历史记录页
- 当前首页已经可以读取本地保存的配置，并根据配置决定工作模式。
- 当前首页已经具备请求真实接口的前端代码入口：会在真实模式下按配置调用 `GET {baseUrl}/api/latest?deviceId=xxx`。
- 但截至目前，前后端尚未完成联调，真实模式下如果接口不可用、返回不符合预期或未配置完整参数，首页会保持“等待真实数据”状态，不显示任何虚构数据。
- 当前 `useMock = false` 时，首页不会显示伪造测量值；如果未成功取到真实数据，界面显示 `--` 和等待类文案。

---

## 二、当前前端已完成内容

### 1. 首页当前已完成的模块

首页当前包含以下模块：

1. 顶部状态卡片
   - 标题：`传感器监测看板`
   - 副标题：根据模式显示 `等待真实数据` 或 `当前为演示模式`
   - 设备在线状态
   - 人体检测状态
   - 最近更新时间

2. 当前配置状态区
   - 当前模式：`真实数据模式 / 演示模式`
   - 当前 `baseUrl`
   - 当前 `deviceId`

3. 环境指标区
   - 温度
   - 湿度
   - 光照度
   - CO2 浓度

4. 设备状态区
   - 设备编号
   - 刷新间隔
   - 网络连接状态
   - 人体检测状态

5. 操作按钮区
   - 手动刷新
   - 查看历史记录
   - 服务器配置

### 2. 配置页当前已保存的字段

配置页当前保存以下字段：

- `baseUrl`
- `wsUrl`
- `deviceId`
- `refreshInterval`
- `useMock`

并且已经使用：

- `uni.setStorageSync`
- `uni.getStorageSync`

进行本地持久化。

### 3. 首页与配置页目前已经实现的联动

当前已经完成的联动包括：

- 配置页保存后，首页在 `onLoad / onShow` 时会重新读取本地配置。
- 首页会根据 `useMock` 判断使用：
  - 演示模式
  - 真实数据模式
- 首页会根据 `baseUrl + deviceId` 组合请求地址：

```text
GET {baseUrl}/api/latest?deviceId=xxx
```

- 首页支持手动刷新。
- 首页支持按 `refreshInterval` 自动轮询刷新。
- 页面离开时会清除定时器，避免重复请求。

### 4. 当前还未完成的内容

以下内容目前**尚未完成或尚未联调完成**：

1. 历史记录页尚未接入真实历史接口。
   - 当前 `history` 页面只是“暂无真实历史数据”的占位页面。
   - 还没有请求 `GET /api/history`。

2. WebSocket 尚未接入。
   - 配置页已经有 `wsUrl` 字段。
   - 但前端当前尚未真正建立 WebSocket 连接。

3. `POST /api/report` 尚未在前端调用。
   - 该接口预期由设备端或采集端上报数据使用，不是当前前端主动调用的功能。

4. 首页虽然已经具备请求真实接口的前端逻辑，但目前没有与一个确定可用的后端接口完成联调确认。

5. 首页当前对接口字段的兼容逻辑是“按约定字段直接读取”。
   - 如果后端字段命名不一致，前端不会自动转换。
   - 如果请求失败或字段缺失，前端会退回等待状态。

---

## 三、配置字段约定

当前前端本地配置使用统一存储键：

```text
sensor_dashboard_config
```

存储方式：

- 读取：`uni.getStorageSync('sensor_dashboard_config')`
- 保存：`uni.setStorageSync('sensor_dashboard_config', payload)`

### 配置结构

```json
{
  "baseUrl": "",
  "wsUrl": "",
  "deviceId": "",
  "refreshInterval": "30",
  "useMock": false
}
```

### 字段说明

#### 1. `baseUrl`
- 含义：HTTP 接口基础地址。
- 示例：`http://192.168.1.100:8080`
- 默认值：`""`
- 用途：首页真实模式下请求最新数据接口时使用。

#### 2. `wsUrl`
- 含义：WebSocket 地址。
- 示例：`ws://192.168.1.100:8080/ws`
- 默认值：`""`
- 用途：当前仅已在配置页保存，前端尚未真正连接。

#### 3. `deviceId`
- 含义：设备编号。
- 示例：`stm32-01`
- 默认值：`""`
- 用途：首页请求最新数据时作为查询参数传给后端。

#### 4. `refreshInterval`
- 含义：首页自动刷新间隔，单位秒。
- 默认值：`"30"`
- 用途：首页自动轮询请求最新数据。
- 说明：当前前端存储为字符串，使用时会转成数字。

#### 5. `useMock`
- 含义：是否启用演示模式。
- 默认值：`false`
- 用途：
  - `false`：真实数据模式
  - `true`：演示模式

---

## 四、首页数据字段约定

当前首页期望后端返回的数据字段如下：

```json
{
  "deviceId": "stm32-01",
  "temp": 25.6,
  "humidity": 61,
  "lux": 328,
  "co2": 612,
  "pir": 1,
  "online": true,
  "updatedAt": "2026-04-05 16:20:30"
}
```

### 字段用途说明

- `deviceId`：设备编号
- `temp`：温度
- `humidity`：湿度
- `lux`：光照度
- `co2`：CO2 浓度
- `pir`：人体检测状态
- `online`：设备是否在线
- `updatedAt`：最近更新时间

### 关于 `pir` 的特别说明

当前前端代码内部对 `pir` 的理想读取方式更适合布尔值：

- `true`：检测到人体活动
- `false`：未检测到人体活动

但本交接文档按业务表达保留了你要求的示例：

```json
"pir": 1
```

建议后端在正式联调时统一以下任一方案：

1. 直接返回布尔值：

```json
"pir": true
```

2. 或返回数字，但前后端联调时明确约定：
   - `1` 表示有人
   - `0` 表示无人

如果后端继续返回 `0/1`，则前端后续建议补一层兼容转换。

---

## 五、前端期望的后端接口

前端当前期望后端提供以下接口：

1. `GET /api/latest?deviceId=xxx`
2. `GET /api/history?deviceId=xxx&limit=50`
3. `POST /api/report`
4. `WebSocket /ws`

其中：

- **当前前端已经实际写入代码并会调用的**：`GET /api/latest`
- **当前前端尚未接入但已规划的**：`GET /api/history`、`POST /api/report`、`WebSocket /ws`

---

## 六、接口说明

### 1. `GET /api/latest?deviceId=xxx`

#### 作用
用于首页获取指定设备的最新一条传感器数据。

#### 请求方法
`GET`

#### 请求参数
Query 参数：

- `deviceId`：设备编号，必填

示例：

```text
GET /api/latest?deviceId=stm32-01
```

#### 前端当前调用方式
当前前端封装位于：

- `src/utils/api.js`

请求逻辑：

- 使用 `uni.request`
- 超时时间：`10000ms`
- 完整地址：

```text
{baseUrl}/api/latest?deviceId=xxx
```

#### 返回数据格式
建议返回：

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

#### 错误时前端如何处理
当前前端处理方式：

- 请求失败：保持等待真实数据状态
- HTTP 非 2xx：保持等待真实数据状态
- `baseUrl` 或 `deviceId` 为空：不请求，直接保持等待真实数据状态
- 页面字段保持：
  - 温度 / 湿度 / 光照 / CO2 为 `--`
  - 人体状态为等待类文案
  - 最近更新时间为 `--`

---

### 2. `GET /api/history?deviceId=xxx&limit=50`

#### 作用
用于历史记录页获取指定设备的历史数据列表。

#### 请求方法
`GET`

#### 请求参数
Query 参数：

- `deviceId`：设备编号，必填
- `limit`：返回条数，选填，建议默认 `50`

示例：

```text
GET /api/history?deviceId=stm32-01&limit=50
```

#### 返回数据格式
建议返回数组：

```json
[
  {
    "deviceId": "stm32-01",
    "temp": 25.6,
    "humidity": 61,
    "lux": 328,
    "co2": 612,
    "pir": true,
    "online": true,
    "updatedAt": "2026-04-05 16:20:30"
  },
  {
    "deviceId": "stm32-01",
    "temp": 25.4,
    "humidity": 60,
    "lux": 320,
    "co2": 608,
    "pir": false,
    "online": true,
    "updatedAt": "2026-04-05 16:19:30"
  }
]
```

#### 当前前端状态
- 当前页面尚未调用该接口。
- 当前历史页仍是空状态占位页面。

#### 错误时前端如何处理
建议保持空状态，即：

- 显示“暂无真实历史数据”
- 不显示伪造历史记录

---

### 3. `POST /api/report`

#### 作用
用于设备端、网关端或采集服务向后端上报最新传感器数据。

#### 请求方法
`POST`

#### 请求体建议
建议 JSON：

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

#### 返回数据格式
建议返回：

```json
{
  "success": true,
  "message": "ok"
}
```

#### 当前前端状态
- 当前前端页面未调用该接口。
- 该接口主要面向采集端/设备端，不是当前前端的主动行为。

#### 错误时前端如何处理
前端当前没有直接依赖该接口，因此没有直接处理逻辑。

---

### 4. `WebSocket /ws`

#### 作用
用于实时推送最新传感器数据到前端，减少轮询延迟。

#### 协议
`WebSocket`

#### 地址
建议：

```text
ws://host:port/ws
```

#### 消息格式建议
建议后端主动推送：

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

#### 当前前端状态
- 当前前端尚未真正连接 WebSocket。
- 配置页已保留 `wsUrl` 字段，供后续接入使用。

#### 错误时前端如何处理
建议 WebSocket 不可用时：

- 前端继续使用 HTTP 轮询
- 页面保持当前已有数据显示或等待状态
- 不显示伪造数据

---

## 七、当前前端页面状态说明

### 首页

当前首页行为如下：

1. 在真实模式下，如果未取到数据，显示 `--`
2. 当前模式会显示：
   - `真实数据模式`
   - `演示模式`
3. 首页会显示当前 `baseUrl` 和 `deviceId`
4. 自动刷新逻辑依赖 `refreshInterval`
5. 离开页面时会清除定时器
6. 请求失败时不会回退到 mock 数据，而是保持等待真实数据状态
7. 手动刷新按钮会再次触发最新数据请求

### 配置页

当前配置页行为如下：

1. 可编辑并保存：
   - `baseUrl`
   - `wsUrl`
   - `deviceId`
   - `refreshInterval`
   - `useMock`
2. 点击“保存配置”后，写入本地存储并提示成功
3. 点击“恢复默认”后，恢复空配置和默认刷新间隔

### 历史页

当前历史页行为如下：

1. 尚未接入真实历史接口
2. 当前仅展示空状态说明：`暂无真实历史数据`

---

## 八、后端实现建议

建议后端先按最小可运行方案实现，方便尽快联调。

### 推荐技术栈

- Node.js
- Express
- ws

### 建议的最小实现

1. 不需要数据库
2. 先用内存保存最近 `100` 条数据
3. 维护两个核心内存结构：
   - `latestByDeviceId`
   - `historyByDeviceId`
4. 每次 `POST /api/report` 后：
   - 更新该设备的 latest
   - 追加到 history
   - history 超过 100 条时截断旧数据
   - 通过 WebSocket 广播最新数据

### 推荐后端内部逻辑

#### 当收到 `POST /api/report`
1. 校验 `deviceId`
2. 更新最新数据缓存
3. 历史数组头插或尾插一条记录
4. 限制每个设备历史保留最近 100 条
5. 向 `/ws` 连接的客户端广播最新数据

#### 当收到 `GET /api/latest`
1. 按 `deviceId` 返回该设备最新一条数据
2. 若没有数据，返回空对象或 404，二选一即可，但建议前后端统一约定

#### 当收到 `GET /api/history`
1. 按 `deviceId` 取历史列表
2. 按 `limit` 截取最近 N 条返回

### 建议优先级

建议后端优先顺序：

1. 先实现 `POST /api/report`
2. 再实现 `GET /api/latest`
3. 再实现 `GET /api/history`
4. 最后补 `WebSocket /ws`

这样前端可以先完成首页联调，再继续完善历史页与实时推送。

---

## 九、给后端的联调注意事项

1. `baseUrl` 前端会自动去掉结尾的 `/`，再拼接 `/api/latest`
2. 当前首页读取字段名是固定的：
   - `temp`
   - `humidity`
   - `lux`
   - `co2`
   - `pir`
   - `online`
   - `updatedAt`
3. 如果后端返回字段名不同，前端当前不会自动适配
4. 当前前端更适合接收：
   - `pir: true/false`
   - `online: true/false`
5. 若后端暂时返回 `pir: 0/1`，建议后续联调时明确转换规则

---

## 十、当前前端代码中的相关位置

### 首页
- `src/pages/index/index.vue`

### 配置页
- `src/pages/settings/index.vue`

### 历史页
- `src/pages/history/index.vue`

### 最新数据请求封装
- `src/utils/api.js`

---

## 十一、结论

当前前端已经完成了：

- 页面结构
- 配置持久化
- 首页读取配置
- 首页真实模式/演示模式切换逻辑
- 首页最新数据 HTTP 请求入口
- 手动刷新与定时刷新框架

当前最需要后端配合完成的是：

1. 提供稳定可用的 `GET /api/latest`
2. 约定清楚字段命名与 `pir` 的数据类型
3. 继续补 `GET /api/history`
4. 后续再接 `WebSocket /ws`

只要后端先把 `POST /api/report` + `GET /api/latest` 跑通，当前前端首页就可以开始进入真实联调阶段。
