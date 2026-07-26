import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
await mkdir("_qa/ui", { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader-webgl",
    "--enable-webgl",
    "--ignore-gpu-blocklist"
  ]
});
const report = [];

async function product(width, height) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    hasTouch: true,
    isMobile: true
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.stack || String(error)));
  page.on("console", message => {
    if (message.type() === "error" && !message.text().includes("Failed to load resource")) {
      errors.push(message.text());
    }
  });
  await page.goto("http://127.0.0.1:5207/", { waitUntil: "domcontentloaded" });
  const idle = await page.evaluate(() => {
    const urls = performance.getEntriesByType("resource").map(entry => entry.name);
    return {
      engineObjectCreated: Boolean(window.__SB_QA__),
      modelLoaded: urls.some(url => url.includes("rabbit6.glb")),
      engineLoaded: urls.some(url => url.includes("SkatingBunny"))
    };
  });
  await page.screenshot({ path: `_qa/ui/idle-${width}x${height}.png` });

  await page.getByRole("button", { name: "开始" }).click({ force: true });
  await page.waitForFunction(() => window.__SB_QA__?.game?.rabbit, null, { timeout: 60000 });
  await page.waitForTimeout(2950);
  const spawnAudit = await page.evaluate(() => {
    const game = window.__SB_QA__.game;
    const samples = Array.from({ length: 250 }, () => {
      const point = game.findCarrotSpawnPoint(0.8);
      return game.getScreenPosition(point);
    });
    return {
      unsafe: samples.filter((sample) => !sample.visible).length,
      minX: Math.min(...samples.map((sample) => sample.x)),
      maxX: Math.max(...samples.map((sample) => sample.x)),
      minY: Math.min(...samples.map((sample) => sample.y)),
      maxY: Math.max(...samples.map((sample) => sample.y))
    };
  });
  const ghostState = await page.evaluate(() => ({
    rabbit: window.__SB_QA__.game.rabbit.position.toArray(),
    speed: window.__SB_QA__.game.heroSpeed.toArray(),
    carrots: window.__SB_QA__.carrots,
    ghostVisible: !document.querySelector("#ghost-demo").hidden
  }));
  await page.screenshot({ path: `_qa/ui/ghost-${width}x${height}.png` });

  await page.touchscreen.tap(width * 0.74, height * 0.52);
  await page.waitForTimeout(380);
  const interaction = await page.evaluate(() => ({
    jumping: window.__SB_QA__.game.isJumping,
    target: window.__SB_QA__.game.targetHeroUVPos.toArray(),
    rabbitY: window.__SB_QA__.game.rabbit.position.y
  }));
  await page.screenshot({ path: `_qa/ui/interaction-${width}x${height}.png` });

  let pickupAudit;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const current = await page.evaluate(() => window.__SB_QA__.carrots);
    if (current >= 5) break;
    await page.waitForFunction(() =>
      !window.__SB_QA__.game.isExploding &&
      window.__SB_QA__.game.carrot.visible &&
      window.__SB_QA__.game.carrot.position.y >= .3
    );
    const collectAudit = await page.evaluate(() => window.__SB_QA__.collect());
    if (attempt === 0) {
      pickupAudit = collectAudit;
      await page.waitForTimeout(150);
      await page.screenshot({ path: `_qa/ui/collect-${width}x${height}.png` });
      await page.waitForTimeout(1000);
    } else {
      await page.waitForTimeout(1150);
    }
    console.log("collect", width, attempt, await page.evaluate(() => ({
      carrots: window.__SB_QA__.carrots,
      exploding: window.__SB_QA__.game.isExploding,
      complete: window.__SB_QA__.game.isComplete,
      resultHidden: document.querySelector("#result").hidden
    })));
  }
  await page.waitForFunction(() => !document.querySelector("#result").hidden, null, { timeout: 10000 });
  const complete = await page.evaluate(() => ({
    carrots: window.__SB_QA__.carrots,
    resultVisible: !document.querySelector("#result").hidden,
    carrotProgress: document.querySelector("#score-value").textContent,
    points: Number(document.querySelector("#points-value").textContent),
    finalScore: Number(document.querySelector("#final-score").textContent),
    combo: document.querySelector("#combo-value").textContent
  }));
  await page.screenshot({ path: `_qa/ui/result-${width}x${height}.png` });
  await page.getByRole("button", { name: "排行榜" }).click();
  await page.waitForTimeout(250);
  const rankState = await page.evaluate(() => ({
    showing: document.querySelector("#leaderboard").classList.contains("is-showing"),
    download: document.querySelector(".sb-rank-download a")?.textContent || ""
  }));
  await page.screenshot({ path: `_qa/ui/rank-${width}x${height}.png` });
  report.push({ viewport: `${width}x${height}`, idle, spawnAudit, ghostState, interaction, pickupAudit, complete, rankState, errors });
  await context.close();
}

await product(390, 844);
await product(320, 568);

const baseline = await browser.newPage({ viewport: { width: 390, height: 844 } });
const baselineErrors = [];
baseline.on("pageerror", error => baselineErrors.push(error.stack || String(error)));
await baseline.goto("http://127.0.0.1:5207/?baseline=1", { waitUntil: "domcontentloaded" });
await baseline.waitForFunction(() => window.__SB_QA__?.game?.rabbit, null, { timeout: 60000 });
await baseline.waitForTimeout(500);
await baseline.screenshot({ path: "_qa/ui/baseline-390x844.png" });
report.push({
  viewport: "baseline-390x844",
  rabbit: await baseline.evaluate(() => window.__SB_QA__.game.rabbit.position.toArray()),
  errors: baselineErrors
});

await writeFile("_qa/ui/state.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();
