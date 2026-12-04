import Database from "better-sqlite3";
import fs from "fs";
import os from "os";
import path from "path";
import { NextResponse } from "next/server";
import { closeDbConnection, getDb, getDbFilePath, getSqlite } from "@/db";
import { requireApiAuth } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const sqlite = getSqlite();
  const tmpFile = path.join(
    os.tmpdir(),
    `tcm-clinic-backup-${Date.now()}.db`
  );

  try {
    await sqlite.backup(tmpFile);
    const buffer = fs.readFileSync(tmpFile);
    const stamp = new Date().toISOString().slice(0, 10);

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/x-sqlite3",
        "Content-Disposition": `attachment; filename="tcm-clinic-backup-${stamp}.db"`,
        "Cache-Control": "no-store",
      },
    });
  } finally {
    if (fs.existsSync(tmpFile)) {
      fs.unlinkSync(tmpFile);
    }
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "請選擇有效的 SQLite (.db) 備份檔案" },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // Validate SQLite header signature ("SQLite format 3\0")
  if (
    buffer.length < 100 ||
    buffer.subarray(0, 16).toString("utf8") !== "SQLite format 3\0"
  ) {
    return NextResponse.json(
      { error: "檔案格式無效：這不是標準的 SQLite 資料庫備份檔。" },
      { status: 400 }
    );
  }

  const tmpVerify = path.join(os.tmpdir(), `tcm-restore-${Date.now()}.db`);
  try {
    fs.writeFileSync(tmpVerify, buffer);

    // Verify integrity & required tables before touching live database
    const verifyDb = new Database(tmpVerify, { readonly: true });
    try {
      const check = verifyDb.pragma("integrity_check") as Array<{
        integrity_check: string;
      }>;
      if (!check.length || check[0]?.integrity_check !== "ok") {
        return NextResponse.json(
          { error: "備份檔案損毀（SQLite integrity_check 未通過）。" },
          { status: 400 }
        );
      }

      const tables = verifyDb
        .prepare("SELECT name FROM sqlite_master WHERE type='table'")
        .all() as Array<{ name: string }>;
      const tableNames = new Set(tables.map((t) => t.name));
      const required = ["clinic_settings", "patients", "herbs", "visits"];
      for (const req of required) {
        if (!tableNames.has(req)) {
          return NextResponse.json(
            { error: `備份檔缺少必要資料表（${req}），還原已中止。` },
            { status: 400 }
          );
        }
      }
    } finally {
      verifyDb.close();
    }

    const dbPath = getDbFilePath();
    // Save a safety copy of current DB before replacing
    const safetyCopy = `${dbPath}.pre-restore-${Date.now()}.bak`;
    if (fs.existsSync(dbPath)) {
      const currentSqlite = getSqlite();
      await currentSqlite.backup(safetyCopy);
    }

    closeDbConnection();
    for (const suffix of ["", "-wal", "-shm"]) {
      const p = `${dbPath}${suffix}`;
      if (fs.existsSync(/*turbopackIgnore: true*/ p)) {
        fs.unlinkSync(/*turbopackIgnore: true*/ p);
      }
    }

    fs.copyFileSync(tmpVerify, dbPath);
    // Re-open connection cleanly
    getDb();

    return NextResponse.json({
      ok: true,
      message: "資料庫已成功還原（系統同時已自動保留還原前安全快照）。",
    });
  } catch (err) {
    console.error("Restore failed:", err);
    return NextResponse.json(
      { error: "資料庫還原過程發生錯誤，請確認檔案未受損。" },
      { status: 500 }
    );
  } finally {
    if (fs.existsSync(tmpVerify)) {
      fs.unlinkSync(tmpVerify);
    }
  }
}
