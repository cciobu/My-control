import { NextResponse } from "next/server";
import { createServerClientForApp } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createServerClientForApp();
  if (!supabase) return NextResponse.json({ error: "Supabase is not configured" }, { status: 500 });

  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: membership } = await supabase
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", auth.user.id)
    .eq("role", "owner")
    .limit(1)
    .maybeSingle();
  if (!membership) return NextResponse.json({ error: "Owner organisation not found" }, { status: 404 });

  const { error } = await supabase
    .from("google_integrations")
    .delete()
    .eq("organization_id", membership.organization_id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.redirect(new URL("/settings?google_drive=disconnected", request.url));
}
