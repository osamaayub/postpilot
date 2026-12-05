// Demo from the YouTube video "Next.js auth from scratch, Part 3".
// Logs in, keeps a copy of the session cookie, clicks "Log out of every device", then tries the copy.
// Run the app first (npm run build && npm start), then: node scripts/logout-everywhere-demo.mjs
// Needs Playwright: npm i -D playwright && npx playwright install chromium
import { chromium } from "playwright";
const BASE = process.env.BASE ?? "http://localhost:3000";
const email = `aisha${Date.now() % 10000}@example.com`;
const b = await chromium.launch(); const ctx = await b.newContext(); const p = await ctx.newPage();
await p.goto(BASE + "/signup");
await p.fill("#name", "Aisha Khan"); await p.fill("#email", email); await p.fill("#password", "correct-horse-42");
await p.click("button[type=submit]"); await p.waitForURL("**/write");
const cookie = (await ctx.cookies()).find((c) => c.name === "postpilot_session").value;
console.log("1. logged in as", email, "and copied the cookie");
await p.goto(BASE + "/settings"); await p.click("text=Log out of every device"); await p.waitForURL("**/login");
console.log("2. clicked Log out of every device");
for (const path of ["/history", "/settings"]) {
  let url = BASE + path, hops = [], jar = cookie;
  for (let i = 0; i < 6; i++) {
    const r = await fetch(url, { headers: jar ? { cookie: "postpilot_session=" + jar } : {}, redirect: "manual" });
    if (/postpilot_session=;/.test(r.headers.get("set-cookie") ?? "")) jar = null; // the browser drops a deleted cookie
    const loc = r.headers.get("location"); hops.push(`${r.status}${loc ? " " + new URL(loc, BASE).pathname : ""}`);
    if (!loc) { const html = await r.text(); hops.push(html.includes("Aisha Khan") ? "(shows Aisha Khan)" : "(no user data)"); break; }
    url = new URL(loc, BASE).href;
  }
  console.log(`3. GET ${path} with the copied cookie -> ${hops.join(" -> ")}`);
}
const api = await fetch(BASE + "/api/generate", { method: "POST", headers: { cookie: "postpilot_session=" + cookie, "content-type": "application/json" }, body: "{}" });
console.log("4. POST /api/generate with the copied cookie ->", api.status, JSON.stringify(await api.json()));
await b.close();
