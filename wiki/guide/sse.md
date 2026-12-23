# SSE 实时推送

smtc2web 新增了 SSE 端点 `GET /api/now/stream`，主题可以通过它实时接收正在播放的信息，不再需要高频轮询 `/api/now`。

原有的 `GET /api/now` JSON 端点保持不变，旧主题仍可继续使用。

## 接口说明

- 请求：`GET /api/now/stream`
- 响应头：`Content-Type: text/event-stream; charset=utf-8`
- 事件名：`now`
- 事件数据：与 `GET /api/now` 返回的 `Song` JSON 完全一致

连接建立后，服务端会先推送一份当前状态快照；之后只要媒体内容发生变化，就会推送新的 `now` 事件。服务端会定期发送注释作为 keep-alive，并在服务器重载或关闭时结束连接。

## 主题接入示例

主题中可以直接使用浏览器原生的 `EventSource`：

```js
const info = reactive({
  title: null,
  artist: null,
  album: null,
  album_art: null,
  position: "00:00",
  duration: "00:00",
  pct: 0,
  is_playing: false,
});

function applyData(data) {
  if (data.font_family) {
    document.documentElement.style.setProperty(
      "--smtc-font-family",
      data.font_family,
    );
  }
  Object.assign(info, {
    ...data,
    pct: parseFloat((data.pct ?? 0).toFixed(1)),
  });
}

const source = new EventSource("/api/now/stream");

// 注意：事件名是 now，不能使用 onmessage。
source.addEventListener("now", (event) => {
  try {
    applyData(JSON.parse(event.data));
  } catch (e) {
    console.error("sse parse error", e);
  }
});

// 组件卸载或页面销毁时关闭连接
// source.close();
```

`EventSource` 会自动处理断线重连；如果连接状态变成 `EventSource.CLOSED`，可以稍后重新创建连接。

## 兼容旧版 smtc2web

旧版 smtc2web 没有 `/api/now/stream` 端点。第三方主题如果希望同时兼容新旧版本，可以在 SSE 不可用时回退到 `/api/now` 轮询：

```js
let source = null;
let pollTimer = null;

function startPolling() {
  if (pollTimer !== null) return;
  const poll = async () => {
    try {
      const res = await fetch("/api/now", { cache: "no-store" });
      if (res.ok) applyData(await res.json());
      pollTimer = setTimeout(poll, info.is_playing ? 100 : 200);
    } catch (e) {
      pollTimer = setTimeout(poll, 250);
    }
  };
  poll();
}

function connect() {
  if (typeof EventSource === "undefined") {
    startPolling();
    return;
  }

  source = new EventSource("/api/now/stream");
  source.addEventListener("now", (event) => {
    try {
      applyData(JSON.parse(event.data));
    } catch (e) {
      console.error("sse parse error", e);
    }
  });
  source.onerror = () => {
    if (source && source.readyState === EventSource.CLOSED) {
      source = null;
      startPolling();
    }
  };
}

connect();
```

如果主题是通过 `smtc2web-dev init` 创建的，直接使用生成项目中的 `src/lib/smtc2web.ts` 即可：其中的 `watchNow` 已经优先使用 SSE，并在旧版服务上自动回退轮询。

默认主题 `src-tauri/frontend/main.js` 也已经切换到 SSE，可以作为完整参考。

## 注意事项

- 事件名是 `now`，必须使用 `addEventListener("now", ...)` 监听，`onmessage` 不会收到该事件。
- 使用相对路径请求 `/api/now/stream`，不要写死主机名或端口，确保开发预览与正式环境都能正常工作。
- 服务端已显式返回 `charset=utf-8`，中文歌名、艺术家等信息不会乱码。
- 服务端只保证连接建立时发送一次当前快照，不会补发历史事件；断线重连后会收到最新状态。
- 主题卸载或页面销毁时记得调用 `source.close()` 释放连接。
