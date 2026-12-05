/** Office-friendly message from a failed Prisma/pg connection. */
export function describeDatabaseError(error: unknown): string {
  if (error instanceof Error) {
    const msg = error.message;
    if (msg.includes("DATABASE_URL is not set")) {
      return "DATABASE_URL is not set on the server. Add it in Vercel → Settings → Environment Variables (use your Supabase connection string).";
    }
    if (
      msg.includes("ENOTFOUND") ||
      msg.includes("getaddrinfo") ||
      msg.includes("ETIMEOUT")
    ) {
      return "Could not reach the database host. Check DATABASE_URL — on Vercel, use Supabase’s pooler URL (not only the direct db.*.supabase.co link).";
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