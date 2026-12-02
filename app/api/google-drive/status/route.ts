import { NextResponse } from "next/server";
import { createServerClientForApp } from "@/lib/supabase/server";
import { isGoogleDriveConfigured } from "@/lib/google-drive";

export async function GET() {
  const configured = isGoogleDriveConfigured();
  const supabase = await createServerClientForApp();
  if (!supabase) return NextResponse.json({ connected: false, email: null, configured, workspace: false });

  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ connected: false, email: null, configured, workspace: false, authenticated: false, authEmail: null }, { status: 401 });

  const { data: membership, error: membershipError } = await supabase
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", auth.user.id)
    .eq("role", "owner")
    .limit(1)
    .maybeSingle();
  if (membershipError) {
    console.error("Google Drive status could not read organization membership:", membershipError);
    return NextResponse.json({ connected: false, email: null, configured, workspace: false, authenticated: true, authEmail: auth.user.email ?? null, membershipCheckFailed: true });
  }
  if (!membership) return NextResponse.json({ connected: false, email: null, configured, workspace: false, authenticated: true, authEmail: auth.user.email ?? null });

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
    authenticated: true,
    authEmail: auth.user.email ?? null,
  });
}
