const { chromium } = require("playwright"),
  path = require("path"),
  { pathToFileURL } = require("url"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 940 } });
    p.setDefaultTimeout(3500);
    const errors = [],
      requests = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (/^http/.test(r.url())) requests.push(r.url());
    });
    await p.goto(
      pathToFileURL(path.resolve(__dirname, "../dist/index.html")).href,
    );
    const one = (s) => p.locator(s).first(),
      btn = (t) => p.getByRole("button", { name: t, exact: true }).first(),
      view = async () => {
        await one(".draft textarea").waitFor();
        assert.equal(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          true,
        );
      };
    await view();
    await p.screenshot({
      path: path.join(require("os").tmpdir(), "desk-desktop.png"),
      fullPage: true,
    });
    await one("summary").click();
    assert.match(await one("pre").innerText(), /lookup_order/);
    await btn("审核通过").click();
    assert.equal(await one(".draft textarea").getAttribute("readonly"), "");
    await btn("重新编辑").click();
    await one(".draft textarea").fill("Your refund has been issued.");
    assert(await btn("审核通过").isDisabled());
    await btn("还原草稿").click();
    const ticket = (i) => p.locator(".ticket").nth(i);
    await ticket(1).click();
    await btn("运行 Agent").click();
    await p.waitForTimeout(320);
    await ticket(2).click();
    await btn("运行 Agent").click();
    await view();
    assert.match(await one(".draft textarea").inputValue(), /Denver/);
    await ticket(1).click();
    assert.equal(await p.locator(".draft textarea").count(), 0);
    await btn("运行 Agent").click();
    await btn("停止运行").click();
    await btn("运行 Agent").click();
    await view();
    await p.setViewportSize({ width: 390, height: 844 });
    await view();
    await p.screenshot({
      path: path.join(require("os").tmpdir(), "desk-mobile.png"),
      fullPage: true,
    });
    await btn("新建工单").click();
    await p.selectOption("select", "US-5312");
    await p.fill("form textarea", "Please cancel my order.");
    await btn("创建并分析").click();
    await view();
    assert.match(await one(".rule").innerText(), /发货前/);
    await btn("审核通过").click();
    await btn("已审核").click();
    assert.equal(await p.locator(".ticket").count(), 1);
    await btn("全部").click();
    await p.fill("input[type=search]", "CX-1042");
    assert.equal(await p.locator(".ticket").count(), 1);
    await ticket(0).click();
    await btn("运行 Agent").click();
    await view();
    assert.match(await one(".rule").innerText(), /发货后/);
    for (const width of [320, 375, 768, 960, 1024, 1280, 1920]) {
      await p.setViewportSize({ width, height: 800 });
      await view();
    }
    assert.deepEqual(requests, []);
    assert.deepEqual(errors, []);
    console.log("offline browser checks passed");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
