import { NextResponse } from "next/server";
import { createServerClientForApp } from "@/lib/supabase/server";
import { googleDriveConfig } from "@/lib/google-drive";

export async function GET(request: Request) {
  try {
    const supabase = await createServerClientForApp();
    if (!supabase) return NextResponse.redirect(new URL("/login", request.url));
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return NextResponse.redirect(new URL("/login", request.url));

    const { data: membership, error: membershipError } = await supabase.from("organization_members")
      .select("organization_id").eq("user_id", auth.user.id).eq("role", "owner").limit(1).maybeSingle();
    if (membershipError) {
      console.error("Google Drive OAuth could not read organization membership:", membershipError);
      return NextResponse.redirect(new URL("/settings?google_drive=workspace_check_failed", request.url));
    }
    if (!membership) return NextResponse.redirect(new URL("/settings?google_drive=workspace_missing", request.url));

    const { clientId, redirectUri } = googleDriveConfig();
    const state = crypto.randomUUID();
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("access_type", "offline");
    url.searchParams.set("prompt", "consent select_account");
    url.searchParams.set("scope", "openid email https://www.googleapis.com/auth/drive.file");
    url.searchParams.set("state", state);

    const response = NextResponse.redirect(url);
    response.cookies.set("google_drive_oauth_state", `${state}:${auth.user.id}`, {
      httpOnly: true,
      sameSite: "lax",
      secure: request.url.startsWith("https://"),
      maxAge: 600,
      path: "/",
    });
    return response;
  } catch (error) {
    console.error("Google Drive OAuth could not start:", error);
    const code = error instanceof Error && error.message.includes("environment variables are not configured")
      ? "not_configured"
      : "error";
    return NextResponse.redirect(new URL(`/settings?google_drive=${code}`, request.url));
  }
}
