import { NextResponse } from "next/server";
import { z } from "zod";
import { ACCESS } from "@/lib/admin/roles";
import { adminFromRequest } from "@/lib/admin/session";
import { todayStartIso } from "@/lib/admin/stats";
import { getServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const pageSchema = z.coerce.number().int().min(1).max(100_000);
const itemSchema = z.string().trim().min(1).max(80);
const PAGE_SIZE = 10;

const escapeLikePattern = (value: string) =>
  value.replace(/[\\%_]/g, "\\$&");

export async function GET(req: Request) {
  try {
    const session = await adminFromRequest({ roles: ACCESS.stats });
    if (!session) {
      return NextResponse.json(
        { ok: false, message: "Please sign in again." },
        { status: 401 },
      );
    }

    const params = new URL(req.url).searchParams;
    const item = itemSchema.safeParse(params.get("item"));
    const page = pageSchema.safeParse(params.get("page") ?? "1");
    if (!item.success || !page.success) {
      return NextResponse.json(
        { ok: false, message: "Invalid item or page number." },
        { status: 422 },
      );
    }

    const supabase = getServiceClient();
    const from = (page.data - 1) * PAGE_SIZE;
    const { data, error, count } = await supabase
      .from("tab_items")
      .select("id, tab_id, qty, paid_at", { count: "exact" })
      .not("paid_at", "is", null)
      .gte("paid_at", todayStartIso())
      .ilike("name", escapeLikePattern(item.data))
      .order("paid_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;

    const rows = data ?? [];
    const tabIds = [...new Set(rows.map((row) => row.tab_id as string))];
    const namesByTab = new Map<string, string>();
    if (tabIds.length > 0) {
      const { data: tabs, error: tabsError } = await supabase
        .from("tabs")
        .select("id, name")
        .in("id", tabIds);
      if (tabsError) throw tabsError;
      for (const tab of tabs ?? []) {
        namesByTab.set(tab.id as string, tab.name as string);
      }
    }

    return NextResponse.json({
      orders: rows.map((row) => ({
        id: row.id,
        name: namesByTab.get(row.tab_id as string) ?? "",
        qty: row.qty,
        paid_at: row.paid_at,
      })),
      page: page.data,
      pageSize: PAGE_SIZE,
      total: count ?? 0,
    });
  } catch (error) {
    console.error("item orders route:", error);
    return NextResponse.json(
      { ok: false, message: "Unable to load customers for this item." },
      { status: 500 },
    );
  }
}
