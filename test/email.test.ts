import { afterEach, describe, expect, it, vi } from "vitest";

const load = async (vars: Record<string, string>) => {
  vi.stubEnv("SESSION_SECRET", "x".repeat(32));
  for (const k of ["RESEND_API_KEY", "EMAIL_FROM", "APP_URL", "VERCEL_PROJECT_PRODUCTION_URL"]) vi.stubEnv(k, vars[k] ?? "");
  vi.stubEnv("NODE_ENV", vars.NODE_ENV ?? "production");
  return import("@/server/email");
};
const message = { to: "a@example.com", subject: "Hi", text: "secret-link", html: "<p>secret-link</p>" };

describe("email", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.resetModules(); });

  it("is off in production until both a key and an address are set", async () => {
    expect((await load({})).canSendEmail()).toBe(false);
    vi.resetModules();
    expect((await load({ RESEND_API_KEY: "re_1" })).canSendEmail()).toBe(false);
    vi.resetModules();
    const vercel = await load({ RESEND_API_KEY: "re_1", VERCEL_PROJECT_PRODUCTION_URL: "app.example.com" });
    expect(vercel.canSendEmail()).toBe(true);
    expect(vercel.appUrl()).toBe("https://app.example.com");
  });

  it("never logs the message in production", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await expect((await load({})).sendEmail(message)).rejects.toThrow("RESEND_API_KEY");
    expect(log).not.toHaveBeenCalled();
  });

  it("sends through Resend and reports a refusal", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(new Response("{}")).mockResolvedValueOnce(new Response("bad domain", { status: 403 }));
    vi.stubGlobal("fetch", fetch);
    const { sendEmail } = await load({ RESEND_API_KEY: "re_1", EMAIL_FROM: "PostPilot <hi@example.com>" });
    await sendEmail(message);
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ from: "PostPilot <hi@example.com>", ...message });
    await expect(sendEmail(message)).rejects.toThrow("403");
  });
});
