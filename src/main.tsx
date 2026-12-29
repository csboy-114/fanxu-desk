import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Sailboat,
  Search,
  Plus,
  ChevronRight,
  ChevronDown,
  RotateCcw,
  ShieldCheck,
  ArrowRight,
  Check,
  Truck,
  ScrollText,
  Package,
  Copy,
  Clock3,
  Workflow,
  Play,
  X,
  Square,
  Mail,
  FilePenLine,
  Headphones,
  Inbox,
  LoaderCircle,
  Info,
  LockKeyhole,
  PenLine,
  TriangleAlert,
} from "lucide-react";
import {
  tickets,
  orders,
  rules,
  run,
  guard,
  type Event,
  type Ticket,
  type Result,
} from "./agent";

type RecordState = {
  events: Event[];
  draft: string;
  result?: Result;
  approved?: boolean;
  mode?: boolean;
  error?: string;
};
const empty = (): RecordState => ({ events: [], draft: "" });
const steps = {
  lookup_order: Package,
  track_package: Truck,
  find_policy: ScrollText,
  draft_reply: FilePenLine,
};
async function modelRun(
  id: string,
  emit: (e: Event) => void,
  signal: AbortSignal,
) {
  const res = await fetch("/api/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
    signal,
  });
  if (!res.ok || !res.body) throw Error("模型服务暂不可用，请稍后重试。");
  const stream = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "",
    result: Result | undefined;
  while (true) {
    const chunk = await stream.read();
    if (chunk.done) break;
    const lines = (buffer + chunk.value).split("\n");
    buffer = lines.pop()!;
    for (const line of lines) {
      const data = JSON.parse(line);
      if (data.error) throw Error(data.error);
      if (data.event) emit(data.event);
      if (data.result) result = data.result;
    }
  }
  if (!result) throw Error("连接已中断，请重试。");
  return result;
}
const wait = (signal: AbortSignal) =>
  new Promise<void>((done, fail) => {
    const timer = setTimeout(done, 270);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        fail(signal.reason);
      },
      { once: true },
    );
  });
function App() {
  const [items, setItems] = useState(tickets),
    [id, select] = useState(tickets[0].id);
  const [records, setRecords] = useState<Record<string, RecordState>>({});
  const [query, search] = useState(""),
    [filter, setFilter] = useState("全部");
  const [loading, setLoading] = useState(false),
    [online, setOnline] = useState(false),
    [enabled, setEnabled] = useState(false);
  const [dialog, setDialog] = useState(""),
    [notice, setNotice] = useState("");
  const dlg = useRef<HTMLDialogElement>(null),
    controller = useRef<AbortController>(),
    timer = useRef(0);
  const backup = useRef<{ id: string; state: RecordState }>();
  const body = useRef<HTMLElement>(null),
    edit = useRef<HTMLTextAreaElement>(null);
  const ticket = items.find((x) => x.id === id)!,
    rec = records[id] || empty(),
    r = rec.result;
  const ev = r?.evidence,
    order = ev?.order,
    scan = ev?.scan,
    topic = ev?.topic;
  const approved = !!rec.approved,
    untrusted = guard(rec.draft);
  const canModel = enabled && tickets.some((t) => t.id === id);
  const status = (key: string) =>
    records[key]?.approved
      ? "已审核"
      : records[key]?.result
        ? "待审核"
        : "未处理";
  const filtered = items.filter(
    (x) =>
      (filter === "全部" || status(x.id) === filter) &&
      [x.name, x.subject, x.order, x.message, x.id]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const total = items.filter((x) => records[x.id]?.approved).length;
  function toast(v: string) {
    setNotice(v);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(""), 2800);
  }
  function update(changes: Partial<RecordState>) {
    setRecords((old) => ({ ...old, [id]: { ...old[id], ...changes } }));
  }
  function cancel() {
    controller.current?.abort();
    controller.current = undefined;
    setLoading(false);
    const previous = backup.current;
    if (previous)
      setRecords((old) => ({ ...old, [previous.id]: previous.state }));
    backup.current = undefined;
  }
  function openItem(key: string) {
    if (key !== id) {
      cancel();
      select(key);
      setOnline(false);
      setNotice("");
    }
    if (innerWidth <= 960)
      requestAnimationFrame(() =>
        body.current?.scrollIntoView({ block: "start" }),
      );
  }
  async function execute(t: Ticket, model = false, instant = false) {
    cancel();
    const ctrl = (controller.current = new AbortController()),
      signal = ctrl.signal;
    const previous = records[t.id] || empty();
    backup.current = { id: t.id, state: previous };
    setLoading(true);
    const store = (v: RecordState) => {
      if (!signal.aborted) setRecords((old) => ({ ...old, [t.id]: v }));
    };
    let events: Event[] = [];
    store({ ...empty(), mode: model });
    function emit(event: Event) {
      events = [...events, event];
      store({ events, draft: "", mode: model });
    }
    try {
      const result = model
        ? await modelRun(t.id, emit, signal)
        : await run(
            t,
            emit,
            undefined,
            signal,
            instant ? undefined : () => wait(signal),
          );
      store({ events, result, draft: result.evidence.reply!, mode: model });
    } catch (err) {
      if (!signal.aborted) {
        if (previous.result) {
          store(previous);
          toast("本次分析失败，已恢复上次草稿。");
        } else
          store({
            events,
            draft: "",
            error: (err as Error).message,
            mode: model,
          });
      }
    } finally {
      if (!signal.aborted) {
        setLoading(false);
        controller.current = undefined;
        backup.current = undefined;
      }
    }
  }
  useEffect(() => {
    execute(tickets[0], false, true);
    if (location.protocol === "http:" && location.hostname === "127.0.0.1")
      fetch("/api/status")
        .then((x) => x.json())
        .then((x) => setEnabled(!!x.enabled))
        .catch(() => {});
    return () => controller.current?.abort();
  }, []);
  useEffect(() => {
    if (dialog) dlg.current?.showModal();
    else dlg.current?.close();
  }, [dialog]);
  function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget),
      message = String(data.get("message")).trim();
    if (!message) return;
    const t = {
      id: "CX-" + (1049 + items.length - tickets.length),
      name: "Alex Doe",
      message,
      subject: message.slice(0, 52),
      order: String(data.get("order")),
      time: "刚刚",
    };
    setItems([t, ...items]);
    setDialog("");
    setFilter("全部");
    search("");
    openItem(t.id);
    setOnline(false);
    execute(t);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(rec.draft);
      toast("已复制到剪贴板，未发送消息。");
    } catch {
      edit.current?.select();
      if (document.execCommand("copy")) toast("草稿已复制");
      else toast("已选中文字，请手动复制。");
    }
  }
  function start() {
    if (r && (approved || rec.draft !== ev?.reply)) setDialog("覆盖草稿");
    else execute(ticket, online && canModel);
  }
  return (
    <>
      <header>
        <div className="head">
          <div className="brand">
            <span>
              <Sailboat size={23} />
            </span>
            帆序 <b>Desk</b>
          </div>
          <span className="sep" />
          <strong className="title">跨境售后工作台</strong>
          <span className="fill" />
          <button className="info" onClick={() => setDialog("关于演示")}>
            <Info size={15} /> 模拟数据 · 使用说明
          </button>
          <button className="primary" onClick={() => setDialog("新建工单")}>
            <Plus size={16} />
            新建工单
          </button>
        </div>
      </header>
      <main>
        <aside className="inbox panel">
          <div className="bar">
            <Inbox size={19} />
            <h2>工单队列</h2>
            <span className="count">{items.length}</span>
            <span className="fill" />
            <small>{total} 已审核</small>
          </div>
          <div className="search">
            <Search size={16} />
            <input
              type="search"
              aria-label="搜索工单"
              placeholder="搜索买家、订单或消息"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </div>
          <div className="tabs">
            {["全部", "未处理", "待审核", "已审核"].map((tab) => (
              <button
                key={tab}
                aria-pressed={tab === filter}
                onClick={() => setFilter(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="list">
            {filtered.map((t) => (
              <button
                className={"ticket " + (id === t.id ? "selected" : "")}
                key={t.id}
                aria-pressed={id === t.id}
                onClick={() => openItem(t.id)}
              >
                <span className="row">
                  <b>{t.name}</b>
                  <span className="fill" />
                  <small>{t.time}</small>
                </span>
                <span className="subject">{t.subject}</span>
                <span className="row">
                  <small>{t.id}</small>
                  <span className="fill" />
                  <span className={"status s" + status(t.id)}>
                    {status(t.id)}
                  </span>
                </span>
              </button>
            ))}
            {!filtered.length && (
              <div className="blank">
                没有符合条件的工单
                <button
                  onClick={() => {
                    setFilter("全部");
                    search("");
                  }}
                >
                  清空筛选
                </button>
              </div>
            )}
          </div>
        </aside>
        <section ref={body} className="body">
          <article className="panel message">
            <div className="row muted">
              <Mail size={15} /> 美国站 <span>/</span> {id}
              <span className="fill" />
              <span className={"status s" + status(id)}>
                {loading ? "分析中" : status(id)}
              </span>
            </div>
            <h1>{ticket.subject}</h1>
            <div className="buyer">
              <span className="avatar">
                {ticket.name
                  .split(" ")
                  .map((w) => w[0])
                  .join("")}
              </span>
              <b>{ticket.name}</b>
              <small>{ticket.time}</small>
            </div>
            <p lang="en" className="mail">
              {ticket.message}
            </p>
            <div className="order">
              <div className="row">
                <Package size={17} />
                <b>{ticket.order || "订单号待补充"}</b>
                <span className="fill" />
                {order?.amount}
              </div>
              {order && (
                <div className="row">
                  <span>{order.item}</span>
                  <span className="fill" />
                  <strong>
                    {scan
                      ? scan.state === "delivered"
                        ? "已投递"
                        : "运输延迟"
                      : order.status === "shipped"
                        ? "已发货"
                        : "待发货"}
                  </strong>
                </div>
              )}
              {scan && (
                <div className="scan">
                  <Truck size={15} />
                  {scan.carrier} · {scan.date} · {scan.location} · {scan.detail}
                </div>
              )}
            </div>
          </article>
          <article className="panel draft">
            <div className="row">
              <FilePenLine size={18} />
              <h2>英文回复草稿</h2>
              <span className="fill" />
              <small>
                {approved ? "已锁定" : r ? "可编辑 · 刷新后清空" : "仅供审核"}
              </small>
            </div>
            {r && (
              <>
                <textarea
                  lang="en"
                  ref={edit}
                  aria-label="英文回复草稿"
                  value={rec.draft}
                  maxLength={1500}
                  readOnly={approved}
                  onChange={(e) =>
                    update({ draft: e.target.value, approved: false })
                  }
                />
                {untrusted && (
                  <p className="warn">
                    含敏感请求或未经确认的承诺，请修改后审核。
                  </p>
                )}
                <div className="row actions">
                  <small>{rec.draft.length} 字符</small>
                  <span className="fill" />
                  {!approved && rec.draft !== ev?.reply && (
                    <button
                      className="link"
                      onClick={() => update({ draft: ev?.reply })}
                    >
                      还原草稿
                    </button>
                  )}
                  {approved ? (
                    <>
                      <button onClick={() => update({ approved: false })}>
                        <PenLine size={15} />
                        重新编辑
                      </button>
                      <button className="primary" onClick={copy}>
                        <Copy size={15} />
                        复制回复
                      </button>
                    </>
                  ) : (
                    <button
                      className="primary"
                      disabled={untrusted || rec.draft.trim().length < 10}
                      onClick={() => {
                        update({ approved: true });
                        toast("已记录审核结果，未向买家发送消息。");
                      }}
                    >
                      <Check size={16} />
                      审核通过
                    </button>
                  )}
                </div>
              </>
            )}
            {!r && (
              <div className="blank">
                {loading ? <LoaderCircle className="spin" /> : <Headphones />}
                {rec.error ||
                  (loading
                    ? "正在核对订单与售后规则…"
                    : "运行 Agent 后，在这里审阅英文回复。")}
                {!loading && (
                  <button className="primary" onClick={start}>
                    <Play size={15} />
                    运行 Agent
                  </button>
                )}
              </div>
            )}
          </article>
        </section>
        <aside className="right">
          <section className="panel trace">
            <div className="row">
              <Workflow size={19} />
              <h2>Agent 执行记录</h2>
              <span className="fill" />
              <span className="dot">{rec.mode ? "模型" : "离线规则"}</span>
            </div>
            {canModel && (
              <label className="model">
                <input
                  type="checkbox"
                  checked={online}
                  disabled={loading}
                  onChange={(e) => setOnline(e.target.checked)}
                />
                下次运行使用已配置的模型（可能计费）
              </label>
            )}
            <button className="rerun" onClick={loading ? cancel : start}>
              {loading ? (
                <Square size={15} />
              ) : r ? (
                <RotateCcw size={15} />
              ) : (
                <Play size={15} />
              )}
              {loading ? "停止运行" : r ? "重新分析" : "运行 Agent"}
            </button>
            <div className="timeline" key={id} aria-live="polite">
              {rec.events.map((event) => {
                const Icon = steps[event.tool];
                return (
                  <details key={event.tool}>
                    <summary>
                      <span className="step">
                        <Icon size={15} />
                      </span>
                      <span className="desc">
                        <b>{event.label}</b>
                        <small>
                          {event.tool === "draft_reply" && approved
                            ? "已人工审核，未发送"
                            : event.summary}
                        </small>
                      </span>
                      <ChevronRight size={15} />
                    </summary>
                    <pre>
                      {event.tool}(){"\n"}
                      {JSON.stringify(event.data, null, 2)}
                    </pre>
                  </details>
                );
              })}
              {!rec.events.length && !loading && (
                <div className="hint">
                  <Clock3 size={16} />
                  等待运行
                </div>
              )}
            </div>
          </section>
          {r && topic && (
            <section className="panel evidence">
              <div className="row">
                {r.manual ? (
                  <TriangleAlert size={18} />
                ) : (
                  <ShieldCheck size={18} />
                )}
                <h2>
                  {approved
                    ? "人工已审核"
                    : r.manual
                      ? "请人工核查"
                      : "待人工审核"}
                </h2>
              </div>
              <div className="rule">
                <code>{rules[topic][0]}</code>
                <b>{rules[topic][1]}</b>
              </div>
              <p>{r.reason}</p>
              <button className="link" onClick={() => setDialog("售后规则库")}>
                查看模拟规则库
                <ArrowRight size={14} />
              </button>
            </section>
          )}
          <div className="safe">
            <LockKeyhole size={14} />
            仅生成草稿，不会发信、取消订单或退款。
          </div>
        </aside>
      </main>
      <dialog
        ref={dlg}
        onCancel={() => setDialog("")}
        aria-label={dialog || "操作"}
      >
        <div className="row">
          <h2>{dialog}</h2>
          <span className="fill" />
          <button aria-label="关闭" onClick={() => setDialog("")}>
            <X size={18} />
          </button>
        </div>
        {dialog === "新建工单" && (
          <form onSubmit={create}>
            <label>
              模拟订单
              <select name="order">
                {Object.entries(orders).map(([key, o]) => (
                  <option key={key} value={key}>
                    {key} · {o.item} ·{" "}
                    {o.status === "processing" ? "待发货" : "已发货"}
                  </option>
                ))}
                <option value="">没有订单号</option>
              </select>
            </label>
            <label>
              买家消息
              <textarea
                name="message"
                required
                maxLength={600}
                placeholder="例如：I want to cancel my order."
              />
            </label>
            <p>仅使用离线规则。请勿输入真实个人信息。刷新后清空本页数据。</p>
            <button className="primary">
              <Play size={15} />
              创建并分析
            </button>
          </form>
        )}
        {dialog === "覆盖草稿" && (
          <>
            <p>重新分析会覆盖已编辑的内容及审核状态。</p>
            <button
              className="primary"
              onClick={() => {
                setDialog("");
                execute(ticket, online && canModel);
              }}
            >
              确认重新分析
            </button>
          </>
        )}
        {dialog === "售后规则库" && (
          <>
            <p>下列规则均为虚构的店铺内部示例。</p>
            {Object.values(rules).map(([key, title, text]) => (
              <div key={key} className="policy">
                <b>
                  {key}　{title}
                </b>
                <p>{text}</p>
              </div>
            ))}
          </>
        )}
        {dialog === "关于演示" && (
          <>
            <p>
              帆序 Desk
              是跨境售后演示原型，工单、价格、物流和规则均为模拟数据。首次载入会离线分析第一张工单。
            </p>
            <p>
              选择工单，点击「运行
              Agent」。展开右侧步骤可查看工具名与返回结果。核对草稿后点击审核，再复制回复。刷新页面会清空本次操作。
            </p>
            <p>
              默认使用本地规则与英文模板，不访问外部服务。可选模型模式须在本地服务端配置，启用后才会将所选预置样例与工具结果提交给指定服务商。自定义工单始终离线。
            </p>
            <button onClick={() => setDialog("售后规则库")}>
              查看售后规则
              <ChevronDown size={14} />
            </button>
          </>
        )}
      </dialog>
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
