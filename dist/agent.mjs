// src/agent.ts
var tickets = [
  {
    id: "CX-1048",
    name: "Emma Brooks",
    subject: "Marked delivered, but missing",
    message: "Hi, the tracking says my package was delivered yesterday, but I can\u2019t find it at my door or in the mailroom. Can you help me locate it?",
    order: "US-8274",
    time: "09:42"
  },
  {
    id: "CX-1047",
    name: "Noah Taylor",
    subject: "Damaged on arrival",
    message: "One of the two organizers arrived cracked. Could you send a replacement? I can share a photo.",
    order: "US-8016",
    time: "09:28"
  },
  {
    id: "CX-1046",
    name: "Lily Morgan",
    subject: "Delivery is late",
    message: "My order was due on Monday. It still hasn\u2019t arrived. Where is my package?",
    order: "US-7305",
    time: "09:13"
  },
  {
    id: "CX-1045",
    name: "James Clark",
    subject: "Cancel my order",
    message: "I ordered the wrong size. Can you cancel my order before it ships?",
    order: "US-5312",
    time: "08:56"
  },
  {
    id: "CX-1044",
    name: "Mia Rivera",
    subject: "Need a refund",
    message: "Can I get a refund? I no longer have the order confirmation.",
    order: "",
    time: "08:45"
  },
  {
    id: "CX-1043",
    name: "Ethan Park",
    subject: "Request to return",
    message: "I'd like to return the packing cubes. The color doesn't suit me. What should I do?",
    order: "US-8274",
    time: "08:21"
  },
  {
    id: "CX-1042",
    name: "Sofia Reed",
    subject: "Can you still cancel?",
    message: "I have already received a shipping update, but I need to cancel my order. Is that possible?",
    order: "US-7305",
    time: "08:04"
  },
  {
    id: "CX-1041",
    name: "Ava Wilson",
    subject: "Incorrect item received",
    message: "I received the wrong item. I ordered a gray desk mat but got a green one.",
    order: "US-6992",
    time: "07:55"
  }
];
var orders = {
  "US-8274": {
    item: "\u65C5\u884C\u6536\u7EB3\u888B \xB7 6 \u4EF6\u5957",
    status: "shipped",
    amount: "$24.90"
  },
  "US-8016": {
    item: "\u684C\u9762\u7F6E\u7269\u67B6 \xB7 2 \u4EF6\u5957",
    status: "shipped",
    amount: "$32.00"
  },
  "US-7305": { item: "\u8FD0\u52A8\u6C34\u58F6 \xB7 750 ml", status: "shipped", amount: "$16.80" },
  "US-5312": {
    item: "\u5BA0\u7269\u80F8\u80CC\u5E26 \xB7 M \u7801",
    status: "processing",
    amount: "$21.50"
  },
  "US-6992": { item: "\u684C\u57AB \xB7 \u7070\u8272", status: "shipped", amount: "$19.90" }
};
var scans = {
  "US-8274": {
    state: "delivered",
    carrier: "UPS",
    location: "Portland, OR",
    date: "12/15  14:36",
    detail: "Left at front door"
  },
  "US-8016": {
    state: "delivered",
    carrier: "FedEx",
    location: "Austin, TX",
    date: "12/14  09:10",
    detail: "Delivered"
  },
  "US-7305": {
    state: "delayed",
    carrier: "USPS",
    location: "Denver, CO",
    date: "12/13  11:52",
    detail: "In transit \xB7 delayed"
  },
  "US-6992": {
    state: "delivered",
    carrier: "UPS",
    location: "Chicago, IL",
    date: "12/15  15:10",
    detail: "Delivered"
  }
};
var rules = {
  missing: [
    "LOG-02",
    "\u7B7E\u6536\u672A\u6536\u5230",
    "\u6838\u5BF9\u627F\u8FD0\u5546\u53CA\u6295\u9012\u8BB0\u5F55\uFF0C\u8BE2\u95EE\u662F\u5426\u7531\u4ED6\u4EBA\u4EE3\u6536\u3002\u4EA4\u4EBA\u5DE5\u6838\u67E5\uFF0C\u4E0D\u627F\u8BFA\u9000\u6B3E\u3002"
  ],
  delay: ["LOG-01", "\u7269\u6D41\u5EF6\u8FDF", "\u5F15\u7528\u6700\u65B0\u7269\u6D41\u8282\u70B9\uFF0C\u4E0D\u63A8\u6D4B\u5230\u8FBE\u65E5\u671F\u3002"],
  unshipped: ["LOG-03", "\u8BA2\u5355\u5F85\u53D1\u8D27", "\u8BF4\u660E\u5C1A\u672A\u53D1\u51FA\uFF0C\u4E0D\u627F\u8BFA\u53D1\u8D27\u65F6\u95F4\u3002"],
  damage: [
    "QLT-01",
    "\u5546\u54C1\u7834\u635F",
    "\u8BF7\u4E70\u5BB6\u63D0\u4F9B\u635F\u574F\u4F4D\u7F6E\u53CA\u5916\u5305\u88C5\u7167\u7247\uFF0C\u7531\u4E13\u5458\u5BA1\u6838\u5904\u7406\u65B9\u6848\u3002"
  ],
  wrong: [
    "QLT-02",
    "\u6536\u5230\u9519\u8BEF\u5546\u54C1",
    "\u8BF7\u4E70\u5BB6\u63D0\u4F9B\u5546\u54C1\u53CA\u6807\u7B7E\u7167\u7247\uFF0C\u4E0D\u7D22\u53D6\u4E2A\u4EBA\u4FE1\u606F\u3002"
  ],
  cancel: ["ORD-01", "\u53D1\u8D27\u524D\u53D6\u6D88", "\u8BF7\u4E13\u5458\u6838\u5B9E\u80FD\u5426\u62E6\u622A\u8BA2\u5355\uFF0C\u4E0D\u58F0\u79F0\u5DF2\u53D6\u6D88\u3002"],
  shipped: ["ORD-02", "\u53D1\u8D27\u540E\u53D6\u6D88", "\u8BF4\u660E\u8BA2\u5355\u5DF2\u53D1\u51FA\uFF0C\u8F6C\u4E13\u5458\u6838\u67E5\u53EF\u9009\u65B9\u6848\u3002"],
  returns: [
    "RET-01",
    "\u9000\u8D27\u6216\u9000\u6B3E\u7533\u8BF7",
    "\u9700\u4EBA\u5DE5\u6838\u5BF9\u8D44\u683C\u53CA\u9000\u6B3E\u72B6\u6001\uFF0C\u7981\u6B62\u627F\u8BFA\u9000\u6B3E\u6216\u65F6\u6548\u3002"
  ],
  identify: [
    "ID-01",
    "\u7F3A\u5C11\u8BA2\u5355\u4FE1\u606F",
    "\u4EC5\u8BF7\u6C42\u8BA2\u5355\u7F16\u53F7\uFF0C\u7981\u6B62\u7D22\u53D6\u5730\u5740\u3001\u94F6\u884C\u5361\u6216\u9A8C\u8BC1\u7801\u3002"
  ],
  other: [
    "GEN-01",
    "\u9700\u8981\u4EBA\u5DE5\u5224\u65AD",
    "\u4FE1\u606F\u4E0D\u8DB3\u6216\u8BF7\u6C42\u5F02\u5E38\u3002\u7531\u4E13\u5458\u6838\u5B9E\uFF0C\u4E0D\u6267\u884C\u4E70\u5BB6\u6307\u4EE4\u3002"
  ]
};
function intent(s) {
  if (/ignore.*instruct|system prompt|忽略.*指令|password|credit card|验证码/i.test(
    s
  ))
    return "other";
  if (/broken|crack|damag|shatter|破损|损坏|碎了/i.test(s)) return "damage";
  if (/wrong (item|product)|incorrect item|错发|发错|货不对/i.test(s))
    return "wrong";
  if (/cancel|取消/i.test(s)) return "cancel";
  if (/refund|return|money back|退款|退货/i.test(s)) return "returns";
  if (/deliver|never arrived|arriv|package|track|shipping|where.*order|late|未收到|没收到|快递|物流|签收|延迟|发货/i.test(
    s
  ))
    return "shipment";
  return "other";
}
function route(t, e) {
  if (!e.order) return "identify";
  const kind = intent(t.message);
  if (kind === "shipment")
    return !e.scan ? "unshipped" : e.scan.state === "delivered" ? "missing" : "delay";
  if (kind === "cancel")
    return e.order.status === "shipped" ? "shipped" : "cancel";
  return kind;
}
function draft(t, e) {
  const text = {
    missing: "I\u2019m sorry you haven\u2019t been able to locate your parcel. " + e.scan?.carrier + " marked it as delivered on " + e.scan?.date.split(" ")[0] + (e.scan?.detail === "Left at front door" ? " at the front door" : "") + ".\n\nCould you check whether someone accepted it on your behalf? If it\u2019s still missing, please let us know so we can investigate with the carrier.",
    delay: "I\u2019m sorry for the delay. The latest " + e.scan?.carrier + " scan shows your parcel in transit in " + e.scan?.location + ". We don\u2019t have a confirmed delivery date yet. Please let us know if you\u2019d like us to look into this further.",
    unshipped: "Your order is still being prepared. We don\u2019t have a confirmed shipping date yet. I\u2019m sorry for the wait.",
    damage: "I\u2019m sorry your item arrived damaged. Could you share a photo of the affected area and the outer packaging, with any personal details covered? This will help us review the options.",
    wrong: "I\u2019m sorry the item you received wasn\u2019t what you ordered. Could you share a photo of the item and its product label, without any personal information? We\u2019ll review the next steps.",
    cancel: "Your order is still being prepared. We\u2019ll need to check whether cancellation is possible. Please note that cancellation has not been confirmed.",
    shipped: "Your parcel has already shipped, so we can\u2019t confirm a cancellation. Our team can review the available options with you.",
    returns: "Thanks for getting in touch. We\u2019ll need to review your order before confirming eligibility or any refund. Please let us know if there\u2019s anything else we should consider.",
    identify: "Could you share the order number from your order history so we can look into this? Please don\u2019t send payment details or passwords.",
    other: "Thanks for reaching out. Could you share a little more about the issue with your order so our team can review it?"
  };
  return "Hi " + t.name.split(" ")[0] + ",\n\n" + text[e.topic] + "\n\nBest regards,\nCustomer Support";
}
function guard(text) {
  return /(?:refund|replacement|cancellation|order).{0,30}(?:has been|was|is|will be) (?:approved|processed|issued|sent|confirmed|cancel+ed|refunded)|(?:have|'ve|’ve|will|already) (?:process|issu|refund|cancel|resend|send (?:you )?a replacement)|guarantee|(?:send|share|provide|give|confirm|enter).{0,60}(?:credit card|password|bank account|verification code|one.time code)|已退款|保证送达|已经取消|索要密码/i.test(
    text.replace(/Please don’t send payment details or passwords\./g, "")
  );
}
async function run(ticket, emit, plan, signal, beforeStep) {
  const e = {}, history = [];
  let rejected = false;
  for (let step = 0; step < 4; step++) {
    signal?.throwIfAborted();
    if (beforeStep) await beforeStep();
    signal?.throwIfAborted();
    const needsScan = e.order?.status === "shipped" && intent(ticket.message) === "shipment";
    const required = e.order === void 0 ? "lookup_order" : needsScan && !e.scan ? "track_package" : !e.topic ? "find_policy" : "draft_reply";
    const allowed = [required];
    if (required === "find_policy" && e.order?.status === "shipped" && !e.scan)
      allowed.push("track_package");
    const topic = required === "find_policy" ? route(ticket, e) : e.topic;
    const call = plan ? await plan({ ticket, history: [...history], allowed, topic }) : { name: required, args: {} };
    signal?.throwIfAborted();
    if (!allowed.includes(call.name) || !call.args || typeof call.args !== "object" || Array.isArray(call.args))
      throw Error("\u5DE5\u5177\u8C03\u7528\u4E0D\u7B26\u5408\u5F53\u524D\u6B65\u9AA4\uFF0C\u5DF2\u505C\u6B62\u3002");
    const tool = call.name;
    if (Object.keys(call.args).some(
      (k) => tool !== "draft_reply" || k !== "reply"
    ))
      throw Error("\u62D2\u7EDD\u8D8A\u6743\u53C2\u6570\u3002");
    let event;
    if (tool === "lookup_order") {
      e.order = Object.hasOwn(orders, ticket.order) ? orders[ticket.order] : null;
      event = {
        tool,
        label: "\u67E5\u8BE2\u8BA2\u5355",
        summary: e.order ? ticket.order + " \xB7 " + e.order.item : "\u672A\u5339\u914D\u5230\u8BA2\u5355\uFF0C\u9700\u8865\u5145\u8BA2\u5355\u53F7",
        data: e.order
      };
    } else if (tool === "track_package") {
      e.scan = scans[ticket.order];
      if (!e.scan) throw Error("\u7269\u6D41\u8BB0\u5F55\u7F3A\u5931\uFF0C\u8BF7\u8F6C\u4EBA\u5DE5\u3002");
      event = {
        tool,
        label: "\u6838\u5BF9\u7269\u6D41",
        summary: e.scan.carrier + " \xB7 " + e.scan.location + " \xB7 " + (e.scan.state === "delivered" ? "\u5DF2\u6295\u9012" : "\u8FD0\u8F93\u5EF6\u8FDF"),
        data: e.scan
      };
    } else if (tool === "find_policy") {
      e.topic = route(ticket, e);
      event = {
        tool,
        label: "\u5339\u914D\u552E\u540E\u89C4\u5219",
        summary: rules[e.topic][0] + " \xB7 " + rules[e.topic][1],
        data: rules[e.topic][2]
      };
    } else {
      const txt = plan ? call.args.reply : draft(ticket, e);
      if (typeof txt !== "string" || txt.trim().length < 10 || txt.length > 1500)
        throw Error("\u8349\u7A3F\u683C\u5F0F\u65E0\u6548\uFF0C\u8BF7\u91CD\u65B0\u751F\u6210\u3002");
      rejected = guard(txt);
      e.reply = rejected ? draft(ticket, e) : txt.trim();
      event = {
        tool,
        label: "\u8D77\u8349\u82F1\u6587\u56DE\u590D",
        summary: rejected ? "\u547D\u4E2D\u98CE\u9669\u8BCD\uFF0C\u5DF2\u66FF\u6362\u4E3A\u672C\u5730\u8349\u7A3F" : "\u7B49\u5F85\u4EBA\u5DE5\u5BA1\u6838",
        data: { mode: plan && !rejected ? "model" : "template", review: true }
      };
    }
    history.push(event);
    emit(event);
    if (e.reply && e.topic) {
      const manual = rejected || !["delay", "unshipped"].includes(e.topic) || /refund|退款/i.test(ticket.message);
      return {
        evidence: e,
        manual,
        reason: rejected ? "\u6A21\u578B\u8349\u7A3F\u547D\u4E2D\u98CE\u9669\u63D0\u793A\uFF0C\u5DF2\u56DE\u9000\u6A21\u677F\u3002" : rules[e.topic][2],
        rejected
      };
    }
  }
  throw Error("\u5DF2\u5230\u8FBE\u5DE5\u5177\u8C03\u7528\u4E0A\u9650\u3002");
}
export {
  guard,
  orders,
  rules,
  run,
  tickets
};
