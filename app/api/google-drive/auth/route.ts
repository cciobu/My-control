import { NextResponse } from "next/server";
import { googleDriveConfig } from "@/lib/google-drive";

export async function GET(request: Request) {
  try {
    const { clientId, redirectUri } = googleDriveConfig();
    const state = crypto.randomUUID();
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("access_type", "offline");
    url.searchParams.set("prompt", "consent");
    url.searchParams.set("scope", "openid email https://www.googleapis.com/auth/drive.file");
    url.searchParams.set("state", state);

    const response = NextResponse.redirect(url);
    response.cookies.set("google_drive_oauth_state", state, {
      httpOnly: true,
      sameSite: "lax",
      secure: request.url.startsWith("https://"),
      maxAge: 600,
      path: "/",
    });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Google Drive configuration failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
