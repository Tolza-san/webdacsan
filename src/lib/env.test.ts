import { describe, expect, it } from "vitest";
import { parseEnv, guiThat } from "./env";

describe("parseEnv", () => {
  it("nhận cấu hình local dùng file SQLite", () => {
    const env = parseEnv({ APP_ENV: "local", DATABASE_URL: "file:local.db" });
    expect(env).toEqual({
      APP_ENV: "local",
      DATABASE_URL: "file:local.db",
      APP_URL: "http://localhost:3000",
    });
  });

  it("báo lỗi khi thiếu APP_ENV", () => {
    expect(() => parseEnv({ DATABASE_URL: "file:local.db" })).toThrow(/APP_ENV/);
  });

  it("báo lỗi khi APP_ENV không phải local, preview hay production", () => {
    expect(() => parseEnv({ APP_ENV: "staging", DATABASE_URL: "file:local.db" })).toThrow(
      /APP_ENV/,
    );
  });

  it("báo lỗi khi thiếu DATABASE_URL", () => {
    expect(() => parseEnv({ APP_ENV: "local" })).toThrow(/DATABASE_URL/);
  });

  it("bắt buộc DATABASE_AUTH_TOKEN khi dùng Turso", () => {
    expect(() =>
      parseEnv({ APP_ENV: "preview", DATABASE_URL: "libsql://webdacsan-preview-tolza.turso.io" }),
    ).toThrow(/DATABASE_AUTH_TOKEN/);
  });

  it("coi chuỗi rỗng là thiếu biến", () => {
    expect(() =>
      parseEnv({
        APP_ENV: "preview",
        DATABASE_URL: "libsql://webdacsan-preview-tolza.turso.io",
        DATABASE_AUTH_TOKEN: "",
      }),
    ).toThrow(/DATABASE_AUTH_TOKEN/);
  });

  it("nhận cấu hình Turso có token", () => {
    const env = parseEnv({
      APP_ENV: "preview",
      DATABASE_URL: "libsql://webdacsan-preview-tolza.turso.io",
      DATABASE_AUTH_TOKEN: "tok",
    });
    expect(env.DATABASE_AUTH_TOKEN).toBe("tok");
  });

  it("không cho production dùng file SQLite", () => {
    expect(() => parseEnv({ APP_ENV: "production", DATABASE_URL: "file:local.db" })).toThrow(
      /production/,
    );
  });

  it("production bắt buộc có RESEND_API_KEY và EMAIL_FROM; local thì không", () => {
    const turso = { DATABASE_URL: "libsql://webdacsan-prod-x.turso.io", DATABASE_AUTH_TOKEN: "t" };
    expect(() => parseEnv({ APP_ENV: "production", ...turso })).toThrow(/RESEND_API_KEY/);
    expect(() =>
      parseEnv({
        APP_ENV: "production",
        ...turso,
        RESEND_API_KEY: "re_x",
        EMAIL_FROM: "Shop <a@b.c>",
        BETTER_AUTH_SECRET: "x".repeat(32),
        BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_x",
        SEPAY_WEBHOOK_KEY: "k",
        CRON_SECRET: "c",
      }),
    ).not.toThrow();
    expect(() => parseEnv({ APP_ENV: "local", DATABASE_URL: "file:local.db" })).not.toThrow();
  });
});
describe("BLOB_READ_WRITE_TOKEN", () => {
  it("tùy chọn ở mọi môi trường; chuỗi rỗng coi như thiếu", () => {
    expect(parseEnv({ APP_ENV: "local", DATABASE_URL: "file:local.db", BLOB_READ_WRITE_TOKEN: "" })).not.toHaveProperty("BLOB_READ_WRITE_TOKEN");
    expect(parseEnv({ APP_ENV: "local", DATABASE_URL: "file:local.db", BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_x" }).BLOB_READ_WRITE_TOKEN).toBe("vercel_blob_rw_x");
  });
});
describe("guiThat", () => {
  it("production luôn gửi thật; nơi khác chỉ khi DEV_SEND_REAL=1", () => {
    expect(guiThat({ APP_ENV: "production" })).toBe(true);
    expect(guiThat({ APP_ENV: "local" })).toBe(false);
    expect(guiThat({ APP_ENV: "preview", DEV_SEND_REAL: "1" })).toBe(true);
  });
});
