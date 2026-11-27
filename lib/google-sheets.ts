import { createServerClientForApp } from "@/lib/supabase/server";

const DRIVE_API = "https://www.googleapis.com/drive/v3";
const SHEETS_API = "https://sheets.googleapis.com/v4";
const FOLDER_NAME = "MY CONTROL - Baza de date";

const modules: Record<string, string> = {
  personal: "Personal",
  business: "Afacere",
  clients: "Clienți",
  projects: "Proiecte",
  finances: "Finanțe",
  goals: "Obiective",
  planning: "Planificare",
  habits: "Obiceiuri",
  reports: "Rapoarte",
  documents: "Documente",
};

type DriveFile = { id: string; name: string };
type SheetValue = string | number | boolean;

async function driveContext() {
  const supabase = await createServerClientForApp();
  if (!supabase) throw new Error("Conectează Supabase și Google Drive în Setări pentru a salva datele în Drive.");

  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Autentificarea a expirat. Conectează-te din nou.");

  const { data: membership } = await supabase.from("organization_members")
    .select("organization_id").eq("user_id", auth.user.id).eq("role", "owner").limit(1).single();
  if (!membership) throw new Error("Nu am găsit organizația proprietarului.");

  const { data: integration, error } = await supabase.from("google_integrations")
    .select("refresh_token,access_token,access_token_expires_at")
    .eq("organization_id", membership.organization_id).maybeSingle();
  if (error || !integration) throw new Error("Conectează Google Drive din Setări.");

  let accessToken = integration.access_token as string | null;
  const expiresAt = integration.access_token_expires_at ? new Date(integration.access_token_expires_at).getTime() : 0;
  if (!accessToken || expiresAt < Date.now() + 60_000) {
    if (!integration.refresh_token) throw new Error("Conexiunea Google Drive a expirat. Deconectează și conectează din nou Drive din Setări.");
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_DRIVE_CLIENT_ID ?? "",
        client_secret: process.env.GOOGLE_DRIVE_CLIENT_SECRET ?? "",
        refresh_token: integration.refresh_token,
        grant_type: "refresh_token",
      }),
    });
    const tokens = await response.json();
    if (!response.ok) throw new Error(tokens.error_description || "Nu s-a putut reînnoi conexiunea Google.");
    accessToken = tokens.access_token;
    const nextExpiry = new Date(Date.now() + Number(tokens.expires_in ?? 3600) * 1000).toISOString();
    await supabase.from("google_integrations").update({ access_token: accessToken, access_token_expires_at: nextExpiry })
      .eq("organization_id", membership.organization_id);
  }
  return accessToken as string;
}

async function googleFetch<T>(token: string, url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...init?.headers },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = (payload as { error?: { message?: string } }).error?.message;
    throw new Error(message || `Google API a răspuns cu ${response.status}.`);
  }
  return payload as T;
}

async function findOrCreateFile(token: string, name: string, mimeType: string, parentId?: string): Promise<DriveFile> {
  const clauses = [`name = '${name.replaceAll("'", "\\'")}'`, `mimeType = '${mimeType}'`, "trashed = false"];
  if (parentId) clauses.push(`'${parentId}' in parents`);
  const query = new URLSearchParams({ q: clauses.join(" and "), fields: "files(id,name)", pageSize: "10", spaces: "drive" });
  const found = await googleFetch<{ files?: DriveFile[] }>(token, `${DRIVE_API}/files?${query}`);
  if (found.files?.[0]) return found.files[0];
  return googleFetch<DriveFile>(token, `${DRIVE_API}/files?fields=id,name`, {
    method: "POST", body: JSON.stringify({ name, mimeType, ...(parentId ? { parents: [parentId] } : {}) }),
  });
}

async function spreadsheetFor(token: string, module: string) {
  const label = modules[module];
  if (!label) throw new Error("Pagina nu are o foaie de date configurată.");
  const folder = await findOrCreateFile(token, FOLDER_NAME, "application/vnd.google-apps.folder");
  const file = await findOrCreateFile(token, `MY CONTROL - ${label}`, "application/vnd.google-apps.spreadsheet", folder.id);
  const spreadsheet = await googleFetch<{ sheets?: { properties: { title: string } }[] }>(token, `${SHEETS_API}/spreadsheets/${file.id}`);
  const sheet = spreadsheet.sheets?.[0]?.properties.title ?? "Sheet1";
  const range = encodeURIComponent(`${sheet}!A:ZZ`);
  return { id: file.id, range };
}

export async function readModuleRows(module: string): Promise<unknown[]> {
  const token = await driveContext();
  const book = await spreadsheetFor(token, module);
  const result = await googleFetch<{ values?: SheetValue[][] }>(token, `${SHEETS_API}/spreadsheets/${book.id}/values/${book.range}`);
  const [headers = [], ...rows] = result.values ?? [];
  return rows.flatMap((row) => {
    if (!row[0]) return [];
    const item: Record<string, unknown> = {};
    const fields: Record<string, unknown> = {};
    headers.forEach((header, index) => {
      const key = String(header);
      const value = row[index];
      if (!key || value === undefined || value === "") return;
      if (key.startsWith("field:")) fields[key.slice(6)] = value;
      else if (key === "tracking") {
        try { item.tracking = JSON.parse(String(value)) as unknown; } catch { item.tracking = []; }
      } else item[key] = value;
    });
    if (Object.keys(fields).length) item.fields = fields;
    return [item];
  });
}

export async function writeModuleRows(module: string, values: unknown[]): Promise<void> {
  const token = await driveContext();
  const book = await spreadsheetFor(token, module);
  const previous = await googleFetch<{ values?: SheetValue[][] }>(token, `${SHEETS_API}/spreadsheets/${book.id}/values/${book.range}`);
  const items = values.map((value) => value as Record<string, unknown>);
  const headers = ["id", ...new Set(items.flatMap((item) => [
    ...Object.keys(item).filter((key) => key !== "id" && key !== "fields"),
    ...Object.keys((item.fields as Record<string, unknown> | undefined) ?? {}).map((key) => `field:${key}`),
  ]))];
  const data: SheetValue[][] = [headers, ...items.map((item) => headers.map((header) => {
    if (header.startsWith("field:")) {
      const value = (item.fields as Record<string, unknown> | undefined)?.[header.slice(6)];
      return typeof value === "number" || typeof value === "boolean" ? value : String(value ?? "");
    }
    const value = header === "id" ? item.id ?? crypto.randomUUID() : item[header];
    if (header === "tracking" && value !== undefined) return JSON.stringify(value);
    return typeof value === "number" || typeof value === "boolean" ? value : String(value ?? "");
  }))];
  while (data.length < (previous.values?.length ?? 0)) data.push(headers.map(() => ""));
  await googleFetch(token, `${SHEETS_API}/spreadsheets/${book.id}/values/${book.range}?valueInputOption=RAW`, {
    method: "PUT", body: JSON.stringify({ range: book.range, majorDimension: "ROWS", values: data }),
  });
}
