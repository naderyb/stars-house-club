import { NextResponse } from "next/server";
import { z } from "zod";
import { ACCESS } from "@/lib/admin/roles";
import { adminFromRequest } from "@/lib/admin/session";
import { getClosedTabOrdersPage } from "@/lib/admin/tabs";

export const runtime = "nodejs";

const pageSchema = z.coerce.number().int().min(1).max(100_000);

export async function GET(req: Request) {
  try {
    const session = await adminFromRequest({ roles: ACCESS.stats });
    if (!session) {
      return NextResponse.json(
        { ok: false, message: "Please sign in again." },
        { status: 401 },
      );
    }

    const parsed = pageSchema.safeParse(
      new URL(req.url).searchParams.get("page") ?? "1",
    );
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: "Invalid page number." },
        { status: 422 },
      );
    }

    return NextResponse.json(await getClosedTabOrdersPage(parsed.data));
  } catch (error) {
    console.error("order history route:", error);
    return NextResponse.json(
      { ok: false, message: "Unable to load order history." },
      { status: 500 },
    );
  }
}
