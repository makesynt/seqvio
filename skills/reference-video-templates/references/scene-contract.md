# 场景实例契约

这是一份作者侧数据约定，不冒充 Seqvio/HyperFrames 原生 schema。实现时映射到工程实际 API。

```json
{
  "id": "refund-route",
  "template": "geometric-agent-explainer/G2",
  "visualRole": "conceptual",
  "takeaway": "请求只路由到匹配的处理器",
  "assets": {"requestIcon": "local.svg", "labels": ["销售", "订单", "帮助"]},
  "focalTarget": "order-node",
  "states": ["request", "route", "selected", "result"],
  "anchors": {"route": "选择对应处理器", "selected": "订单处理器接收请求"},
  "handoffTarget": "order-node",
  "soundEvents": [{"event": "selected", "cue": "ui.click", "syncPoint": "transient"}],
  "verification": ["未选分支没有亮起", "目标与音效共享事件帧"]
}
```

每个素材槽注明：本地路径、可否裁切、透明背景、版权/来源记录、最低展示尺寸。本套仅使用非真人场景，不使用讲述者录像或真人旁叠加图形的模板。

每个事件记录：`beatId / phrase / cueId / targetId / visualEventFrame / audioEventSample / tolerance / measuredError`。动作开始帧、动作落定帧、音效起音点、音效主瞬态点不是同一概念。

设计坐标使用 W、H 的比例；例如 `(0.5W,0.45H)`。建议布局数值必须经过实际画幅验收。字体大小固定到目标画幅的设计 token，长中文内容重新换行，字距为 0。

时间示例中的 p 是一个动作阶段的归一化进度，不是将整段旁白统一匀速拉伸。每个阶段由自己的语义锚点决定区间。`p=clamp((frame-start)/(end-start),0,1)`；end 必须大于 start。位置可用 `p*p*(3-2*p)` 平滑，线性用于匀速追踪，曲线选择以动作意图为准。
