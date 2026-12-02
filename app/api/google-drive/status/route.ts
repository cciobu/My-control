import { NextResponse } from "next/server";
import { createServerClientForApp } from "@/lib/supabase/server";
import { isGoogleDriveConfigured } from "@/lib/google-drive";

export async function GET() {
  const configured = isGoogleDriveConfigured();
  const supabase = await createServerClientForApp();
  if (!supabase) return NextResponse.json({ connected: false, email: null, configured, workspace: false });

  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ connected: false, email: null, configured, workspace: false }, { status: 401 });

  const { data: membership } = await supabase
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", auth.user.id)
    .eq("role", "owner")
    .limit(1)
    .maybeSingle();
  if (!membership) return NextResponse.json({ connected: false, email: null, configured, workspace: false });

  const { data } = await supabase
    .from("google_integrations")
    .select("google_email,access_token_expires_at")
    .eq("organization_id", membership.organization_id)
    .maybeSingle();

  return NextResponse.json({
    connected: Boolean(data?.access_token_expires_at),
    email: data?.google_email ?? null,
    configured,
    workspace: true,
  });
}
