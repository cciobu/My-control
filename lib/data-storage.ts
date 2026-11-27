export async function loadRows<T>(module: string, localKey: string): Promise<{ rows: T[]; cloud: boolean; message?: string }> {
  try {
    const response = await fetch(`/api/data/${module}`, { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Google Drive nu este conectat.");
    const rows = Array.isArray(payload.rows) ? payload.rows as T[] : [];
    localStorage.setItem(localKey, JSON.stringify(rows));
    return { rows, cloud: true };
  } catch (error) {
    const raw = localStorage.getItem(localKey);
    return {
      rows: raw ? JSON.parse(raw) as T[] : [],
      cloud: false,
      message: error instanceof Error ? error.message : "Google Drive nu este disponibil.",
    };
  }
}

export async function saveRows<T>(module: string, localKey: string, rows: T[]): Promise<{ cloud: boolean; message?: string }> {
  localStorage.setItem(localKey, JSON.stringify(rows));
  try {
    const response = await fetch(`/api/data/${module}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Nu s-a putut salva în Google Drive.");
    return { cloud: true };
  } catch (error) {
    return { cloud: false, message: error instanceof Error ? error.message : "Google Drive nu este disponibil." };
  }
}
