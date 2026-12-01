import { NextResponse, connection } from "next/server";
import { getCurrentSession } from "@/lib/auth/server";

/** Вошёл ли игрок: { signedIn, userId }. Токены сюда не попадают. */
export async function GET() {
  await connection();
  const session = await getCurrentSession();
  return NextResponse.json(
    session ? { signedIn: true, userId: session.userId } : { signedIn: false, userId: null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
