import { NextResponse, connection, type NextRequest } from "next/server";
import { parseRuleset } from "@/lib/wrapped/config";
import { getCurrentWrapped, wrappedErrorKind } from "@/lib/wrapped/server";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * GET /api/wrapped?ruleset=osu: итог вошедшего игрока (WrappedData).
 * 401 без входа или с истёкшей сессией, 503 если osu! не ответил.
 */
export async function GET(request: NextRequest) {
  await connection();
  const ruleset = parseRuleset(request.nextUrl.searchParams.get("ruleset"));
  try {
    const data = await getCurrentWrapped(ruleset);
    if (!data)
      return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: NO_STORE });
    return NextResponse.json(data, { headers: NO_STORE });
  } catch (err) {
    const kind = wrappedErrorKind(err);
    if (kind === "expired") {
      return NextResponse.json({ error: "expired" }, { status: 401, headers: NO_STORE });
    }
    console.error("[api/wrapped]", err);
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers: NO_STORE });
  }
}
