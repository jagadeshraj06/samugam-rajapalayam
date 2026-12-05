/** Office-friendly message from a failed Prisma/pg connection. */
export function describeDatabaseError(error: unknown): string {
  if (error instanceof Error) {
    const msg = error.message;
    if (msg.includes("DATABASE_URL is not set")) {
      return "DATABASE_URL is not set on the server. Add it in Vercel → Settings → Environment Variables (use your Supabase connection string).";
    }
    if (
      msg.includes("Can't reach database server") ||
      msg.includes("ENOTFOUND") ||
      msg.includes("getaddrinfo") ||
      msg.includes("ETIMEOUT")
    ) {
      if (msg.includes("db.") && msg.includes(".supabase.co")) {
        return "Vercel cannot use Supabase’s direct host (db.….supabase.co). In Supabase → Project → Connect, choose Session pooler, copy that URI, and set it as DATABASE_URL on Vercel, then redeploy.";
      }
      return "Could not reach the database host. On Vercel, use Supabase’s Session pooler URI (….pooler.supabase.com:5432), not the direct database host.";
    }
    if (msg.includes("password authentication failed")) {
      return "Database password rejected. Update DATABASE_URL with the current Supabase database password.";
    }
    if (msg.includes("SSL") || msg.includes("certificate")) {
      return "Database SSL error. Use Supabase’s connection string with sslmode=require (the app adjusts SSL for Supabase).";
    }
    return msg;
  }
  return "Could not connect to the database.";
}

export function isDatabaseConfigError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = error.message;
  return (
    msg.includes("DATABASE_URL is not set") ||
    msg.includes("ENOTFOUND") ||
    msg.includes("password authentication") ||
    msg.includes("connect")
  );
}