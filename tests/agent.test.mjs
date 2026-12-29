import test from "node:test";
import assert from "node:assert/strict";
import { run, tickets, guard } from "../dist/agent.mjs";
import { createDesk, planner } from "../server.mjs";
const topics = [
  "missing",
  "damage",
  "delay",
  "cancel",
  "identify",
  "returns",
  "shipped",
  "wrong",
];
for (const [i, t] of tickets.entries())
  test(t.id + " " + topics[i], async () => {
    const events = [];
    const result = await run(t, (e) => events.push(e));
    assert.equal(result.evidence.topic, topics[i]);
    assert.deepEqual(
      events.map((e) => e.tool),
      [
        "lookup_order",
        ...([0, 2].includes(i) ? ["track_package"] : []),
        "find_policy",
        "draft_reply",
      ],
    );
    assert.equal(result.rejected, false);
    assert(!guard(result.evidence.reply));
    assert(!/undefined|null/.test(result.evidence.reply));
    assert.equal(result.manual, i !== 2);
  });
test("same request, different observations", async () => {
  for (const [id, topic] of [
    ["US-8274", "missing"],
    ["US-5312", "unshipped"],
    ["US-7305", "delay"],
    ["", "identify"],
  ]) {
    const r = await run(
      { ...tickets[0], order: id, message: "Where is my package?" },
      () => {},
    );
    assert.equal(r.evidence.topic, topic);
  }
});
test("unrecognized requests go to review", async () => {
  const r = await run(
    { ...tickets[0], message: "Please change the colour." },
    () => {},
  );
  assert.equal(r.evidence.topic, "other");
  assert.equal(r.manual, true);
});
test("a model cannot issue refunds or change order scope", async () => {
  for (const c of [
    { name: "refund", args: {} },
    { name: "lookup_order", args: { id: "US-5312" } },
    { name: "draft_reply", args: { reply: "ok" } },
  ]) {
    await assert.rejects(
      run(
        tickets[0],
        () => assert.fail(),
        async () => c,
      ),
      /越权|步骤/,
    );
  }
});
test("abort an in-flight step without publishing its result", async () => {
  const ac = new AbortController();
  await assert.rejects(
    run(
      tickets[1],
      () => assert.fail(),
      async () => {
        ac.abort();
        return { name: "lookup_order", args: {} };
      },
      ac.signal,
    ),
    { name: "AbortError" },
  );
});
test("replace an unsafe draft with the local template", async () => {
  const r = await run(
    tickets[2],
    () => {},
    async ({ allowed: [name] }) => ({
      name,
      args:
        name === "draft_reply" ? { reply: "Your refund has been issued." } : {},
    }),
  );
  assert(r.rejected && r.manual && !guard(r.evidence.reply));
});
test("a malformed model response is rejected", async () => {
  const fn = planner({ endpoint: "https://example.invalid" }, async () =>
    Response.json({ choices: [] }),
  );
  await assert.rejects(
    run(tickets[0], () => {}, fn),
    /Unexpected/,
  );
});
test("stream the tool calls from a simulated model, reject non-fixture input", async () => {
  const config = {
    endpoint: "https://example.invalid",
    model: "fake",
    key: "test-only",
  };
  let calls = 0;
  const server = createDesk(config, async (url, init) => {
    assert.equal(url, config.endpoint);
    const req = JSON.parse(init.body);
    assert.equal(req.messages.filter((x) => x.role === "tool").length, calls++);
    const name = req.tools[0].function.name;
    const args =
      name === "draft_reply"
        ? { reply: "Hello, could someone have accepted this parcel for you?" }
        : {};
    return Response.json({
      choices: [
        {
          message: {
            tool_calls: [
              {
                type: "function",
                function: { name, arguments: JSON.stringify(args) },
              },
            ],
          },
        },
      ],
    });
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  try {
    const origin = "http://127.0.0.1:" + server.address().port;
    const post = (data, source = origin) =>
      fetch(origin + "/api/run", {
        method: "POST",
        headers: { Origin: source, "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    const data = { id: tickets[0].id };
    assert.equal((await post(data, "https://example.invalid")).status, 403);
    assert.equal((await post({ ...data, message: "private" })).status, 400);
    assert.equal((await post({ id: "custom" })).status, 400);
    assert.equal(calls, 0);
    const res = await post(data);
    assert.equal(res.status, 200);
    const lines = (await res.text())
      .trim()
      .split("\n")
      .map((x) => JSON.parse(x));
    assert.equal(lines.length, 5);
    assert.equal(calls, 4);
    assert.equal(lines[3].event.data.mode, "model");
    assert.equal(lines[4].result.evidence.topic, "missing");
    assert.match(lines[4].result.evidence.reply, /accepted/);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
