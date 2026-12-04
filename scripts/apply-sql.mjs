#!/usr/bin/env node
import "dotenv/config";
import fs from "node:fs";
import pg from "pg";

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error("Usage: node scripts/apply-sql.mjs <file.sql>...");
  process.exit(1);
}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes("supabase.co")
    ? { rejectUnauthorized: false }
    : undefined,
});

try {
  for (const file of files) {
    const sql = fs.readFileSync(file, "utf8");
    console.log("Applying", file);
    await pool.query(sql);
    console.log("OK", file);
  }
} finally {
  await pool.end();
}
