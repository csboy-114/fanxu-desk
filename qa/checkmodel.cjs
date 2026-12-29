const { chromium } = require("playwright"),
  path = require("path"),
  { pathToFileURL } = require("url"),
  assert = require("node:assert/strict");
(async () => {
  const { createDesk } = await import(
    pathToFileURL(path.resolve(__dirname, "../server.mjs"))
  );
  let calls = 0,
    bad = false;
  const server = createDesk(
    { model: "mock", endpoint: "https://example.invalid" },
    async (url, { body, signal }) => {
      const parsed = JSON.parse(body);
      calls++;
      await require("node:timers/promises").setTimeout(160, undefined, {
        signal,
      });
      const name = bad ? "send_refund" : parsed.tools[0].function.name;
      const args =
        name === "draft_reply"
          ? {
              reply:
                "Hi Emma, the tracking says this was delivered. Can you check whether someone accepted the parcel on your behalf?",
            }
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
    },
  );
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage();
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto("http://127.0.0.1:" + server.address().port);
    const btn = (t) => p.getByRole("button", { name: t, exact: true }).first(),
      view = p.locator(".draft textarea");
    await view.waitFor();
    assert.equal(calls, 0);
    await p.locator(".model input").check();
    await btn("重新分析").click();
    await p.waitForFunction(
      () =>
        document.querySelectorAll("details").length === 1 &&
        !document.querySelector(".draft textarea"),
    );
    await view.waitFor();
    assert.equal(calls, 4);
    assert.match(await view.inputValue(), /^Hi Emma, the tracking/);
    await view.fill("This is a reviewer edit.");
    await btn("重新分析").click();
    await btn("确认重新分析").click();
    await btn("停止运行").click();
    assert.equal(await view.inputValue(), "This is a reviewer edit.");
    await p.waitForTimeout(250);
    bad = true;
    await btn("重新分析").click();
    await btn("确认重新分析").click();
    await view.waitFor();
    assert.equal(await view.inputValue(), "This is a reviewer edit.");
    assert.deepEqual(errors, []);
    console.log(
      "PASS · model mock streamed into browser, rollback after stop or bad calls",
    );
  } finally {
    await b.close();
    server.closeAllConnections();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
