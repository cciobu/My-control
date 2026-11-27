import { NextResponse } from "next/server";
import { readModuleRows, writeModuleRows } from "@/lib/google-sheets";

type Context = { params: Promise<{ module: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const { module } = await params;
    return NextResponse.json({ rows: await readModuleRows(module), storage: "google-drive" });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Nu s-au putut încărca datele." }, { status: 503 });
  }
}

export async function PUT(request: Request, { params }: Context) {
  try {
    const { module } = await params;
    const payload = await request.json();
    if (!Array.isArray(payload.rows)) return NextResponse.json({ error: "Formatul datelor nu este valid." }, { status: 400 });
    await writeModuleRows(module, payload.rows);
    return NextResponse.json({ saved: payload.rows.length, storage: "google-drive" });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Nu s-au putut salva datele." }, { status: 503 });
  }
}
