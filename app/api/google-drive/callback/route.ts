import { NextRequest, NextResponse } from "next/server";
import { createServerClientForApp } from "@/lib/supabase/server";
import { googleDriveConfig } from "@/lib/google-drive";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const [cookieState, oauthUserId] = (request.cookies.get("google_drive_oauth_state")?.value ?? "").split(":");

  if (!code || !state || state !== cookieState) {
    return NextResponse.redirect(new URL("/settings?google_drive=invalid", request.url));
  }

  try {
    const supabase = await createServerClientForApp();
    if (!supabase) throw new Error("Supabase is not configured");

    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return NextResponse.redirect(new URL("/login", request.url));
    if (auth.user.id !== oauthUserId) return NextResponse.redirect(new URL("/settings?google_drive=invalid", request.url));

    const { data: membership, error: membershipError } = await supabase
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", auth.user.id)
      .eq("role", "owner")
      .limit(1)
      .maybeSingle();
    if (membershipError || !membership) throw new Error("Owner organisation could not be found");

    const { clientId, clientSecret, redirectUri } = googleDriveConfig();
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });
    const tokens = await tokenResponse.json();
    if (!tokenResponse.ok) throw new Error(tokens.error_description || "Google authorization failed");

    const googleProfileResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!googleProfileResponse.ok) throw new Error("Nu am putut identifica adresa contului Google conectat.");
    const googleProfile = await googleProfileResponse.json();
    if (!googleProfile.email) throw new Error("Google nu a returnat adresa contului conectat.");

    const expiresAt = new Date(Date.now() + (tokens.expires_in ?? 3600) * 1000).toISOString();
    const { data: previousIntegration } = await supabase.from("google_integrations")
      .select("refresh_token,google_email").eq("organization_id", membership.organization_id).maybeSingle();
    const refreshToken = tokens.refresh_token ?? (
      previousIntegration?.google_email === googleProfile.email ? previousIntegration.refresh_token : null
    );
    if (!refreshToken) throw new Error("Google nu a returnat acces offline pentru acest cont. Reîncearcă autorizarea.");
    const { error } = await supabase
      .from("google_integrations")
      .upsert({
        organization_id: membership.organization_id,
        owner_id: auth.user.id,
        refresh_token: refreshToken,
        access_token: tokens.access_token,
        access_token_expires_at: expiresAt,
        google_email: googleProfile.email ?? null,
      }, { onConflict: "organization_id" });
    if (error) throw error;

    const response = NextResponse.redirect(new URL("/settings?google_drive=connected", request.url));
    response.cookies.delete("google_drive_oauth_state");
    return response;
  } catch (error) {
    console.error("Google Drive callback failed:", error);
    return NextResponse.redirect(new URL("/settings?google_drive=error", request.url));
  }
}
