import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

describe("parseEnv", () => {
  it("nhận cấu hình local dùng file SQLite", () => {
    const env = parseEnv({ APP_ENV: "local", DATABASE_URL: "file:local.db" });
    expect(env).toEqual({ APP_ENV: "local", DATABASE_URL: "file:local.db" });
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
});
