import { NextResponse, connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/server";

/** Вошёл ли игрок: { signedIn, userId, username }. Токены сюда не попадают. */
export async function GET() {
  await connection();
  const user = await getCurrentUser();
  return NextResponse.json(
    user ? { signedIn: true, ...user } : { signedIn: false, userId: null, username: null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
