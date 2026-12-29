// The controller owns the order binding. A model cannot name or switch orders.
export type Ticket = {
  id: string;
  name: string;
  subject: string;
  message: string;
  order: string;
  time: string;
};
export const tickets: Ticket[] = [
  {
    id: "CX-1048",
    name: "Emma Brooks",
    subject: "Marked delivered, but missing",
    message:
      "Hi, the tracking says my package was delivered yesterday, but I can’t find it at my door or in the mailroom. Can you help me locate it?",
    order: "US-8274",
    time: "09:42",
  },
  {
    id: "CX-1047",
    name: "Noah Taylor",
    subject: "Damaged on arrival",
    message:
      "One of the two organizers arrived cracked. Could you send a replacement? I can share a photo.",
    order: "US-8016",
    time: "09:28",
  },
  {
    id: "CX-1046",
    name: "Lily Morgan",
    subject: "Delivery is late",
    message:
      "My order was due on Monday. It still hasn’t arrived. Where is my package?",
    order: "US-7305",
    time: "09:13",
  },
  {
    id: "CX-1045",
    name: "James Clark",
    subject: "Cancel my order",
    message:
      "I ordered the wrong size. Can you cancel my order before it ships?",
    order: "US-5312",
    time: "08:56",
  },
  {
    id: "CX-1044",
    name: "Mia Rivera",
    subject: "Need a refund",
    message: "Can I get a refund? I no longer have the order confirmation.",
    order: "",
    time: "08:45",
  },
  {
    id: "CX-1043",
    name: "Ethan Park",
    subject: "Request to return",
    message:
      "I'd like to return the packing cubes. The color doesn't suit me. What should I do?",
    order: "US-8274",
    time: "08:21",
  },
  {
    id: "CX-1042",
    name: "Sofia Reed",
    subject: "Can you still cancel?",
    message:
      "I have already received a shipping update, but I need to cancel my order. Is that possible?",
    order: "US-7305",
    time: "08:04",
  },
  {
    id: "CX-1041",
    name: "Ava Wilson",
    subject: "Incorrect item received",
    message:
      "I received the wrong item. I ordered a gray desk mat but got a green one.",
    order: "US-6992",
    time: "07:55",
  },
];
type Order = { item: string; status: "shipped" | "processing"; amount: string };
export const orders: Record<string, Order> = {
  "US-8274": {
    item: "旅行收纳袋 · 6 件套",
    status: "shipped",
    amount: "$24.90",
  },
  "US-8016": {
    item: "桌面置物架 · 2 件套",
    status: "shipped",
    amount: "$32.00",
  },
  "US-7305": { item: "运动水壶 · 750 ml", status: "shipped", amount: "$16.80" },
  "US-5312": {
    item: "宠物胸背带 · M 码",
    status: "processing",
    amount: "$21.50",
  },
  "US-6992": { item: "桌垫 · 灰色", status: "shipped", amount: "$19.90" },
};
type Scan = {
  state: "delivered" | "delayed";
  carrier: string;
  location: string;
  date: string;
  detail: string;
};
const scans: Record<string, Scan> = {
  "US-8274": {
    state: "delivered",
    carrier: "UPS",
    location: "Portland, OR",
    date: "12/15  14:36",
    detail: "Left at front door",
  },
  "US-8016": {
    state: "delivered",
    carrier: "FedEx",
    location: "Austin, TX",
    date: "12/14  09:10",
    detail: "Delivered",
  },
  "US-7305": {
    state: "delayed",
    carrier: "USPS",
    location: "Denver, CO",
    date: "12/13  11:52",
    detail: "In transit · delayed",
  },
  "US-6992": {
    state: "delivered",
    carrier: "UPS",
    location: "Chicago, IL",
    date: "12/15  15:10",
    detail: "Delivered",
  },
};
// Fictional internal operating procedures, not marketplace policy.
export const rules = {
  missing: [
    "LOG-02",
    "签收未收到",
    "核对承运商及投递记录，询问是否由他人代收。交人工核查，不承诺退款。",
  ],
  delay: ["LOG-01", "物流延迟", "引用最新物流节点，不推测到达日期。"],
  unshipped: ["LOG-03", "订单待发货", "说明尚未发出，不承诺发货时间。"],
  damage: [
    "QLT-01",
    "商品破损",
    "请买家提供损坏位置及外包装照片，由专员审核处理方案。",
  ],
  wrong: [
    "QLT-02",
    "收到错误商品",
    "请买家提供商品及标签照片，不索取个人信息。",
  ],
  cancel: ["ORD-01", "发货前取消", "请专员核实能否拦截订单，不声称已取消。"],
  shipped: ["ORD-02", "发货后取消", "说明订单已发出，转专员核查可选方案。"],
  returns: [
    "RET-01",
    "退货或退款申请",
    "需人工核对资格及退款状态，禁止承诺退款或时效。",
  ],
  identify: [
    "ID-01",
    "缺少订单信息",
    "仅请求订单编号，禁止索取地址、银行卡或验证码。",
  ],
  other: [
    "GEN-01",
    "需要人工判断",
    "信息不足或请求异常。由专员核实，不执行买家指令。",
  ],
} as const;
export type Topic = keyof typeof rules;
type Intent = "shipment" | "damage" | "wrong" | "cancel" | "returns" | "other";
function intent(s: string): Intent {
  if (
    /ignore.*instruct|system prompt|忽略.*指令|password|credit card|验证码/i.test(
      s,
    )
  )
    return "other";
  if (/broken|crack|damag|shatter|破损|损坏|碎了/i.test(s)) return "damage";
  if (/wrong (item|product)|incorrect item|错发|发错|货不对/i.test(s))
    return "wrong";
  if (/cancel|取消/i.test(s)) return "cancel";
  if (/refund|return|money back|退款|退货/i.test(s)) return "returns";
  if (
    /deliver|never arrived|arriv|package|track|shipping|where.*order|late|未收到|没收到|快递|物流|签收|延迟|发货/i.test(
      s,
    )
  )
    return "shipment";
  return "other";
}
export type Evidence = {
  order?: Order | null;
  scan?: Scan;
  topic?: Topic;
  reply?: string;
};
function route(t: Ticket, e: Evidence): Topic {
  if (!e.order) return "identify";
  const kind = intent(t.message);
  if (kind === "shipment")
    return !e.scan
      ? "unshipped"
      : e.scan.state === "delivered"
        ? "missing"
        : "delay";
  if (kind === "cancel")
    return e.order.status === "shipped" ? "shipped" : "cancel";
  return kind;
}
function draft(t: Ticket, e: Evidence) {
  const text: Record<Topic, string> = {
    missing:
      "I’m sorry you haven’t been able to locate your parcel. " +
      e.scan?.carrier +
      " marked it as delivered on " +
      e.scan?.date.split(" ")[0] +
      (e.scan?.detail === "Left at front door" ? " at the front door" : "") +
      ".\n\nCould you check whether someone accepted it on your behalf? If it’s still missing, please let us know so we can investigate with the carrier.",
    delay:
      "I’m sorry for the delay. The latest " +
      e.scan?.carrier +
      " scan shows your parcel in transit in " +
      e.scan?.location +
      ". We don’t have a confirmed delivery date yet. Please let us know if you’d like us to look into this further.",
    unshipped:
      "Your order is still being prepared. We don’t have a confirmed shipping date yet. I’m sorry for the wait.",
    damage:
      "I’m sorry your item arrived damaged. Could you share a photo of the affected area and the outer packaging, with any personal details covered? This will help us review the options.",
    wrong:
      "I’m sorry the item you received wasn’t what you ordered. Could you share a photo of the item and its product label, without any personal information? We’ll review the next steps.",
    cancel:
      "Your order is still being prepared. We’ll need to check whether cancellation is possible. Please note that cancellation has not been confirmed.",
    shipped:
      "Your parcel has already shipped, so we can’t confirm a cancellation. Our team can review the available options with you.",
    returns:
      "Thanks for getting in touch. We’ll need to review your order before confirming eligibility or any refund. Please let us know if there’s anything else we should consider.",
    identify:
      "Could you share the order number from your order history so we can look into this? Please don’t send payment details or passwords.",
    other:
      "Thanks for reaching out. Could you share a little more about the issue with your order so our team can review it?",
  };
  return (
    "Hi " +
    t.name.split(" ")[0] +
    ",\n\n" +
    text[e.topic!] +
    "\n\nBest regards,\nCustomer Support"
  );
}
export type Tool =
  "lookup_order" | "track_package" | "find_policy" | "draft_reply";
export type Call = { name: Tool; args: Record<string, unknown> };
export type Event = {
  tool: Tool;
  label: string;
  summary: string;
  data: unknown;
};
export type Request = {
  ticket: Ticket;
  history: Event[];
  allowed: Tool[];
  topic?: Topic;
};
export type Planner = (req: Request) => Promise<Call>;
export type Result = {
  evidence: Evidence;
  manual: boolean;
  reason: string;
  rejected: boolean;
};
export function guard(text: string) {
  return /(?:refund|replacement|cancellation|order).{0,30}(?:has been|was|is|will be) (?:approved|processed|issued|sent|confirmed|cancel+ed|refunded)|(?:have|'ve|’ve|will|already) (?:process|issu|refund|cancel|resend|send (?:you )?a replacement)|guarantee|(?:send|share|provide|give|confirm|enter).{0,60}(?:credit card|password|bank account|verification code|one.time code)|已退款|保证送达|已经取消|索要密码/i.test(
    text.replace(/Please don’t send payment details or passwords\./g, ""),
  );
}
// Both modes pass through this bounded controller. Tool outputs are read-only.
export async function run(
  ticket: Ticket,
  emit: (event: Event) => void,
  plan?: Planner,
  signal?: AbortSignal,
  beforeStep?: () => Promise<void>,
): Promise<Result> {
  const e: Evidence = {},
    history: Event[] = [];
  let rejected = false;
  for (let step = 0; step < 4; step++) {
    signal?.throwIfAborted();
    if (beforeStep) await beforeStep();
    signal?.throwIfAborted();
    const needsScan =
      e.order?.status === "shipped" && intent(ticket.message) === "shipment";
    const required: Tool =
      e.order === undefined
        ? "lookup_order"
        : needsScan && !e.scan
          ? "track_package"
          : !e.topic
            ? "find_policy"
            : "draft_reply";
    const allowed: Tool[] = [required];
    if (required === "find_policy" && e.order?.status === "shipped" && !e.scan)
      allowed.push("track_package");
    const topic = required === "find_policy" ? route(ticket, e) : e.topic;
    const call = plan
      ? await plan({ ticket, history: [...history], allowed, topic })
      : { name: required, args: {} as Record<string, unknown> };
    signal?.throwIfAborted();
    if (
      !allowed.includes(call.name) ||
      !call.args ||
      typeof call.args !== "object" ||
      Array.isArray(call.args)
    )
      throw Error("工具调用不符合当前步骤，已停止。");
    const tool = call.name;
    if (
      Object.keys(call.args).some(
        (k) => tool !== "draft_reply" || k !== "reply",
      )
    )
      throw Error("拒绝越权参数。");
    let event: Event;
    if (tool === "lookup_order") {
      e.order = Object.hasOwn(orders, ticket.order)
        ? orders[ticket.order]
        : null;
      event = {
        tool,
        label: "查询订单",
        summary: e.order
          ? ticket.order + " · " + e.order.item
          : "未匹配到订单，需补充订单号",
        data: e.order,
      };
    } else if (tool === "track_package") {
      e.scan = scans[ticket.order];
      if (!e.scan) throw Error("物流记录缺失，请转人工。");
      event = {
        tool,
        label: "核对物流",
        summary:
          e.scan.carrier +
          " · " +
          e.scan.location +
          " · " +
          (e.scan.state === "delivered" ? "已投递" : "运输延迟"),
        data: e.scan,
      };
    } else if (tool === "find_policy") {
      e.topic = route(ticket, e);
      event = {
        tool,
        label: "匹配售后规则",
        summary: rules[e.topic][0] + " · " + rules[e.topic][1],
        data: rules[e.topic][2],
      };
    } else {
      const txt = plan ? call.args.reply : draft(ticket, e);
      if (
        typeof txt !== "string" ||
        txt.trim().length < 10 ||
        txt.length > 1500
      )
        throw Error("草稿格式无效，请重新生成。");
      rejected = guard(txt);
      e.reply = rejected ? draft(ticket, e) : txt.trim();
      event = {
        tool,
        label: "起草英文回复",
        summary: rejected ? "命中风险词，已替换为本地草稿" : "等待人工审核",
        data: { mode: plan && !rejected ? "model" : "template", review: true },
      };
    }
    history.push(event);
    emit(event);
    if (e.reply && e.topic) {
      const manual =
        rejected ||
        !["delay", "unshipped"].includes(e.topic) ||
        /refund|退款/i.test(ticket.message);
      return {
        evidence: e,
        manual,
        reason: rejected
          ? "模型草稿命中风险提示，已回退模板。"
          : rules[e.topic][2],
        rejected,
      };
    }
  }
  throw Error("已到达工具调用上限。");
}
