import { describe, expect, it } from "vitest";
import { checkDatabaseTarget, describeDatabase } from "./migrate-guard";

const PROD = "libsql://webdacsan-prod-tolza.aws-ap-northeast-1.turso.io";
const PREVIEW = "libsql://webdacsan-preview-tolza.aws-ap-northeast-1.turso.io";

describe("describeDatabase", () => {
  it("hiện đường dẫn với file SQLite", () => {
    expect(describeDatabase("file:local.db")).toBe("file SQLite local.db");
  });

  it("hiện tên máy chủ với Turso", () => {
    expect(describeDatabase(PREVIEW)).toBe(
      "Turso webdacsan-preview-tolza.aws-ap-northeast-1.turso.io",
    );
  });
});

describe("checkDatabaseTarget", () => {
  it("cho local dùng file SQLite", () => {
    expect(checkDatabaseTarget({ APP_ENV: "local", DATABASE_URL: "file:local.db" }).ok).toBe(true);
  });

  it("cho preview dùng DB preview", () => {
    expect(checkDatabaseTarget({ APP_ENV: "preview", DATABASE_URL: PREVIEW }).ok).toBe(true);
  });

  it("từ chối preview trỏ vào DB production", () => {
    const result = checkDatabaseTarget({ APP_ENV: "preview", DATABASE_URL: PROD });
    expect(result.ok).toBe(false);
    expect(result.ok === false && result.reason).toMatch(/production/);
  });

  it("từ chối local trỏ vào DB production", () => {
    expect(checkDatabaseTarget({ APP_ENV: "local", DATABASE_URL: PROD }).ok).toBe(false);
  });

  it("cho production dùng DB production", () => {
    expect(checkDatabaseTarget({ APP_ENV: "production", DATABASE_URL: PROD }).ok).toBe(true);
  });

  it("từ chối production trỏ vào DB không mang tên production", () => {
    expect(checkDatabaseTarget({ APP_ENV: "production", DATABASE_URL: PREVIEW }).ok).toBe(false);
  });

  it("không nhầm tên chứa 'prod' ở giữa một từ là DB production", () => {
    const url = "libsql://webdacsan-products-tolza.turso.io";
    expect(checkDatabaseTarget({ APP_ENV: "preview", DATABASE_URL: url }).ok).toBe(true);
  });
});
