"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { Plus, Search, SlidersHorizontal } from "lucide-react";
import { TransactionModal } from "@/components/transaction-modal";
import { loadRows, saveRows } from "@/lib/data-storage";
import type { Transaction } from "@/lib/types";

type Field = {
  key: string;
  label: string;
  type?: "text" | "email" | "tel" | "number" | "date" | "select" | "textarea" | "file";
  required?: boolean;
  options?: string[];
  placeholder?: string;
  full?: boolean;
};

type ModuleConfig = { title: string; subtitle: string; action: string; fields?: Field[]; titleKey?: string };

const modules: Record<string, ModuleConfig> = {
  personal: {
    title: "Gestionare personală", subtitle: "Venituri, cheltuieli, conturi și dezvoltare personală", action: "Adaugă înregistrare",
    fields: [
      { key: "title", label: "Denumire", required: true }, { key: "record_type", label: "Tip înregistrare", type: "select", options: ["Notă", "Cont", "Economii", "Datorie", "Buget", "Dezvoltare personală"] },
      { key: "amount", label: "Sumă", type: "number" }, { key: "currency", label: "Monedă", type: "select", options: ["MDL", "EUR", "USD", "RON"] },
      { key: "date", label: "Dată", type: "date" }, { key: "category", label: "Categorie" }, { key: "description", label: "Descriere", type: "textarea", full: true },
      { key: "notes", label: "Note", type: "textarea", full: true },
    ],
  },
  business: {
    title: "Afacerea mea", subtitle: "Cristi's Space — performanță și operațiuni", action: "Adaugă activitate",
    fields: [
      { key: "title", label: "Denumire activitate", required: true }, { key: "activity_type", label: "Tip activitate", type: "select", options: ["Vânzare", "Achiziție", "Operațiuni", "Marketing", "Administrativ", "Altul"] },
      { key: "contact", label: "Client / furnizor / contact" }, { key: "status", label: "Stare", type: "select", options: ["De planificat", "În desfășurare", "Finalizată", "Anulată"] },
      { key: "date", label: "Dată", type: "date" }, { key: "value", label: "Valoare estimată", type: "number" },
      { key: "description", label: "Descriere și pași următori", type: "textarea", full: true }, { key: "notes", label: "Note interne", type: "textarea", full: true },
    ],
  },
  clients: {
    title: "Clienți", subtitle: "Contacte, oportunități și urmăriri", action: "Adaugă client", titleKey: "full_name",
    fields: [
      { key: "full_name", label: "Nume complet / persoană de contact", required: true }, { key: "company_name", label: "Companie" },
      { key: "client_type", label: "Tip client", type: "select", options: ["Persoană fizică", "Companie", "Lead", "Partener", "Furnizor"] },
      { key: "status", label: "Stare relație", type: "select", options: ["Lead", "Contactat", "Negociere", "Activ", "Inactiv", "Pierdut"] },
      { key: "phone", label: "Telefon", type: "tel" }, { key: "email", label: "Email", type: "email" },
      { key: "city", label: "Oraș" }, { key: "address", label: "Adresă" },
      { key: "lead_source", label: "Sursă lead", placeholder: "Recomandare, website, rețele sociale..." }, { key: "first_contact_date", label: "Data primului contact", type: "date" },
      { key: "last_contact_date", label: "Ultimul contact", type: "date" }, { key: "next_follow_up_date", label: "Urmărire următoare", type: "date" },
      { key: "notes", label: "Note și istoric client", type: "textarea", full: true },
    ],
  },
  projects: {
    title: "Proiecte", subtitle: "Contracte, costuri, plăți și profit", action: "Adaugă proiect",
    fields: [
      { key: "title", label: "Numele proiectului", required: true }, { key: "client", label: "Client asociat" },
      { key: "category", label: "Categorie proiect" }, { key: "status", label: "Stare", type: "select", options: ["Nou", "Ofertare", "Aprobat", "În desfășurare", "În așteptare", "Finalizat", "Anulat"] },
      { key: "start_date", label: "Data începerii", type: "date" }, { key: "deadline", label: "Termen limită", type: "date" },
      { key: "completion_date", label: "Data finalizării", type: "date" }, { key: "contract_value", label: "Valoare contract", type: "number" },
      { key: "currency", label: "Monedă", type: "select", options: ["MDL", "EUR", "USD", "RON"] }, { key: "advance_payment", label: "Avans încasat", type: "number" },
      { key: "materials_cost", label: "Cost materiale", type: "number" }, { key: "labor_cost", label: "Cost manoperă", type: "number" },
      { key: "transport_cost", label: "Cost transport", type: "number" }, { key: "subcontractor_cost", label: "Cost subcontractori", type: "number" },
      { key: "other_costs", label: "Alte costuri", type: "number" }, { key: "payments_received", label: "Alte plăți încasate", type: "number" },
      { key: "description", label: "Descriere și rezultate așteptate", type: "textarea", full: true },
      { key: "notes", label: "Note interne", type: "textarea", full: true },
    ],
  },
  goals: {
    title: "Obiective", subtitle: "Ținte personale și profesionale", action: "Adaugă obiectiv",
    fields: [
      { key: "title", label: "Titlul obiectivului", required: true }, { key: "goal_type", label: "Tip", type: "select", options: ["Personal", "Afacere", "Financiar", "Dezvoltare profesională"] },
      { key: "category", label: "Categorie" }, { key: "priority", label: "Prioritate", type: "select", options: ["Scăzută", "Normală", "Ridicată", "Urgentă"] },
      { key: "start_date", label: "Data începerii", type: "date" }, { key: "deadline", label: "Termen limită", type: "date" },
      { key: "target_value", label: "Valoare țintă", type: "number" }, { key: "current_value", label: "Valoare curentă", type: "number" },
      { key: "status", label: "Stare", type: "select", options: ["Activ", "În așteptare", "Atins", "Anulat"] },
      { key: "description", label: "Descriere și pași de realizare", type: "textarea", full: true },
    ],
  },
  planning: {
    title: "Planificare", subtitle: "Anual, lunar, săptămânal și zilnic", action: "Adaugă plan",
    fields: [
      { key: "title", label: "Titlul planului", required: true }, { key: "level", label: "Nivel", type: "select", options: ["Anual", "Lunar", "Săptămânal", "Zilnic"] },
      { key: "start_date", label: "Început perioadă", type: "date" }, { key: "end_date", label: "Sfârșit perioadă", type: "date" },
      { key: "goal", label: "Obiectiv asociat" }, { key: "priority", label: "Prioritate", type: "select", options: ["Scăzută", "Normală", "Ridicată"] },
      { key: "status", label: "Stare", type: "select", options: ["Planificat", "În desfășurare", "Finalizat", "Amânat"] },
      { key: "objectives", label: "Obiective și rezultate", type: "textarea", full: true }, { key: "tasks", label: "Sarcini și pași", type: "textarea", full: true },
    ],
  },
  habits: {
    title: "Obiceiuri", subtitle: "Rutine și progres zilnic", action: "Adaugă obicei",
    fields: [
      { key: "title", label: "Denumire obicei", required: true }, { key: "frequency", label: "Frecvență", type: "select", options: ["Zilnic", "Săptămânal", "Personalizat"] },
      { key: "target", label: "Țintă", type: "number", placeholder: "Ex. 5" }, { key: "target_unit", label: "Unitate", placeholder: "zile / săptămână, minute..." },
      { key: "start_date", label: "Data începerii", type: "date" }, { key: "status", label: "Stare", type: "select", options: ["Activ", "În pauză", "Încheiat"] },
      { key: "description", label: "Descriere / rutină", type: "textarea", full: true },
    ],
  },
  reports: {
    title: "Rapoarte și revizii", subtitle: "Analiză financiară și progres", action: "Creează raport",
    fields: [
      { key: "title", label: "Titlu revizie", required: true }, { key: "period", label: "Perioadă", type: "select", options: ["Săptămânală", "Lunară", "Anuală"] },
      { key: "start_date", label: "De la", type: "date" }, { key: "end_date", label: "Până la", type: "date" },
      { key: "achievements", label: "Realizări și obiective atinse", type: "textarea", full: true },
      { key: "challenges", label: "Provocări și lecții", type: "textarea", full: true },
      { key: "next_steps", label: "Priorități și pași următori", type: "textarea", full: true },
    ],
  },
  documents: {
    title: "Documente", subtitle: "Contracte, facturi, chitanțe și fotografii", action: "Adaugă document",
    fields: [
      { key: "title", label: "Denumire document", required: true }, { key: "document_type", label: "Tip document", type: "select", options: ["Contract", "Ofertă", "Factură", "Chitanță", "Fotografie", "Altul"] },
      { key: "client", label: "Client asociat" }, { key: "project", label: "Proiect asociat" },
      { key: "date", label: "Data documentului", type: "date" }, { key: "file", label: "Fișier", type: "file", full: true },
      { key: "notes", label: "Descriere / note", type: "textarea", full: true },
    ],
  },
  finances: { title: "Finanțe", subtitle: "Tranzacții personale și de afaceri", action: "Adaugă tranzacție" },
  settings: { title: "Setări", subtitle: "Profil, preferințe și integrări", action: "Salvează modificările" },
};

type TrackingEntry = {
  id: string;
  date: string;
  status: string;
  amount?: number;
  durationMinutes: number;
  note: string;
};

type RecordItem = {
  id: string;
  title: string;
  detail: string;
  date: string;
  fields?: Record<string, string>;
  tracking?: TrackingEntry[];
};

export default function ModulePage() {
  const params = useParams<{ module: string }>();
  const searchParams = useSearchParams();
  const config = modules[params.module] ?? modules.personal;
  const [driveStatus, setDriveStatus] = useState<{ connected: boolean; email: string | null; configured: boolean; workspace: boolean; authenticated?: boolean; authEmail?: string | null; membershipCheckFailed?: boolean } | null>(null);
  const [driveNotice, setDriveNotice] = useState<string | null>(null);
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [recordModal, setRecordModal] = useState(false);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [transactionModal, setTransactionModal] = useState(false);
  const [trackingRecordId, setTrackingRecordId] = useState<string | null>(null);
  const [trackingDate, setTrackingDate] = useState(new Date().toISOString().slice(0, 10));
  const [trackingStatus, setTrackingStatus] = useState("");
  const [trackingAmount, setTrackingAmount] = useState("");
  const [trackingDuration, setTrackingDuration] = useState("");
  const [trackingNote, setTrackingNote] = useState("");
  const [storageMessage, setStorageMessage] = useState<string | null>(null);

  useEffect(() => {
    if (params.module === "settings") return;
    if (params.module === "finances") {
      loadRows<Transaction>("finances", "my-control-transactions").then(({ rows, cloud, message }) => {
        setTransactions(rows);
        setStorageMessage(cloud ? null : message ?? "Datele sunt salvate doar pe acest dispozitiv.");
      });
      return;
    }
    loadRows<RecordItem>(params.module, `my-control-${params.module}`).then(({ rows, cloud, message }) => {
      setRecords(rows);
      setStorageMessage(cloud ? null : message ?? "Datele sunt salvate doar pe acest dispozitiv.");
    });
  }, [params.module]);

  useEffect(() => {
    if (params.module !== "settings") return;
    const driveResult = searchParams.get("google_drive");
    const notices: Record<string, string> = {
      not_configured: "Conectarea Google Drive nu este disponibilă încă. Administratorul aplicației trebuie să finalizeze configurarea integrării. Datele contului tău Google nu sunt necesare pentru această configurare.",
      connected: "Contul Google Drive a fost conectat.",
      disconnected: "Contul Google Drive a fost deconectat.",
      invalid: "Conectarea Google a fost anulată sau sesiunea a expirat. Încearcă din nou.",
      error: "Conectarea nu s-a încheiat. Verifică dacă ai ales contul Google corect și încearcă din nou. Dacă eroarea persistă, contactează administratorul aplicației.",
    };
    setDriveNotice(driveResult ? notices[driveResult] ?? null : null);
    fetch("/api/google-drive/status")
      .then((response) => response.json())
      .then((status) => {
        setDriveStatus(status);
        if (status.configured && driveResult === "not_configured") setDriveNotice(null);
        if (status.workspace && ["workspace_missing", "workspace_check_failed"].includes(driveResult ?? "")) setDriveNotice(null);
      })
      .catch(() => setDriveStatus({ connected: false, email: null, configured: false, workspace: false, authenticated: false, authEmail: null }));
  }, [params.module, searchParams]);

  function saveRecord(event: React.FormEvent) {
    event.preventDefault();
    const fields = config.fields ?? [];
    if (fields.some((field) => field.required && !fieldValues[field.key]?.trim())) return;
    const titleKey = config.titleKey ?? "title";
    const title = fieldValues[titleKey]?.trim() || config.action;
    const record = {
      id: crypto.randomUUID(),
      title,
      detail: fields.filter((field) => field.key !== titleKey).map((field) => fieldValues[field.key] ? `${field.label}: ${fieldValues[field.key]}` : "").filter(Boolean).join(" · "),
      date: new Date().toISOString().slice(0, 10),
      fields: { ...fieldValues },
    };
    const next = [record, ...records];
    setRecords(next);
    void saveRows(params.module, `my-control-${params.module}`, next).then(({ cloud, message }) => setStorageMessage(cloud ? null : message ?? "Salvat local pe acest dispozitiv."));
    setFieldValues({});
    setRecordModal(false);
  }

  function deleteRecord(id: string) {
    if (!window.confirm("Ștergeți această înregistrare?")) return;
    const next = records.filter((record) => record.id !== id);
    setRecords(next);
    void saveRows(params.module, `my-control-${params.module}`, next).then(({ cloud, message }) => setStorageMessage(cloud ? null : message ?? "Salvat local pe acest dispozitiv."));
  }

  function saveTracking(event: React.FormEvent, record: RecordItem) {
    event.preventDefault();
    const durationMinutes = Number(trackingDuration || 0);
    const amount = Number(trackingAmount || 0);
    if (!trackingDate || durationMinutes < 0 || !Number.isFinite(durationMinutes) || (params.module === "goals" && (!Number.isFinite(amount) || amount <= 0))) return;
    const entry: TrackingEntry = {
      id: crypto.randomUUID(),
      date: trackingDate,
      status: trackingStatus || (params.module === "habits" ? "Realizat" : "Finalizat"),
      amount: params.module === "goals" ? amount : undefined,
      durationMinutes,
      note: trackingNote.trim(),
    };
    const next = records.map((item) => {
      if (item.id !== record.id) return item;
      const fields = { ...item.fields };
      if (params.module === "goals") {
        fields.current_value = String(Number(fields.current_value || 0) + amount);
      }
      return { ...item, fields, tracking: [...(item.tracking ?? []), entry] };
    });
    setRecords(next);
    void saveRows(params.module, `my-control-${params.module}`, next).then(({ cloud, message }) => setStorageMessage(cloud ? null : message ?? "Salvat local pe acest dispozitiv."));
    setTrackingRecordId(null);
    setTrackingDate(new Date().toISOString().slice(0, 10));
    setTrackingStatus("");
    setTrackingAmount("");
    setTrackingDuration("");
    setTrackingNote("");
  }

  function saveTransaction(transaction: Transaction) {
    const next = [transaction, ...transactions];
    setTransactions(next);
    void saveRows("finances", "my-control-transactions", next).then(({ cloud, message }) => setStorageMessage(cloud ? null : message ?? "Salvat local pe acest dispozitiv."));
    setTransactionModal(false);
  }

  const visibleRecords = records.filter((record) =>
    `${record.title} ${record.detail}`.toLowerCase().includes(search.toLowerCase()),
  );
  const visibleTransactions = transactions.filter((item) =>
    `${item.description} ${item.category} ${item.related_client ?? ""} ${item.related_project ?? ""}`.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="page">
      <header className="page-header">
        <div><p className="eyebrow">MY CONTROL</p><h1>{config.title ?? (params.module === "finances" ? "Finanțe" : "Setări")}</h1><p className="page-subtitle">{config.subtitle ?? (params.module === "finances" ? "Tranzacții personale și de afaceri" : "Profil, preferințe și integrări")}</p></div>
        {params.module !== "settings" && (
          <button type="button" className="button primary" onClick={() => params.module === "finances" ? setTransactionModal(true) : setRecordModal(true)}><Plus size={17} /> {config.action ?? "Adaugă tranzacție"}</button>
        )}
      </header>

      {params.module === "settings" ? (
        <section className="settings-grid">
          <div className="card settings-card">
            <h2>Profil și organizație</h2>
            <label>Nume complet<input defaultValue="Cristi" /></label>
            <label>Denumirea afacerii<input defaultValue="Cristi&apos;s Space" /></label>
          </div>
          <div className="card settings-card">
            <h2>Preferințe</h2>
            <label>Limbă interfață<select defaultValue="ro"><option value="ro">Română</option><option value="en">English</option></select></label>
            <label>Monedă de raportare<select defaultValue="MDL"><option>MDL</option><option>EUR</option><option>USD</option><option>RON</option></select></label>
          </div>
          <div className="card settings-card">
            <h2>Google Drive</h2>
            <p className="settings-description">Conectează propriul cont Google din aplicație. În Drive-ul conectat se creează câte o foaie pentru fiecare secțiune, iar informațiile adăugate se salvează acolo. Foile pot fi descărcate în format Excel.</p>
            <ol className="drive-steps">
              <li>Apasă <strong>Conectează Google Drive</strong>.</li>
              <li>Alege contul Google în care vrei să păstrezi datele.</li>
              <li>Verifică permisiunile cerute și apasă <strong>Continuă</strong> sau <strong>Permite</strong>.</li>
              <li>Revino în MY CONTROL și verifică adresa contului afișată aici.</li>
            </ol>
            {driveNotice && <p className="storage-notice" role="status">{driveNotice}</p>}
            {driveStatus?.authEmail && <p className="settings-description">Cont MY CONTROL autentificat: {driveStatus.authEmail}</p>}
            {driveStatus?.connected ? (
              <>
                <p className="settings-description">Conectat: {driveStatus.email ?? "cont Google"}</p>
                <a className="button secondary settings-action" href="/api/google-drive/auth">Conectează alt cont Google</a>
                <form action="/api/google-drive/disconnect" method="post"><button className="button secondary settings-action" type="submit">Deconectează</button></form>
              </>
            ) : driveStatus?.configured && driveStatus.workspace ? (
              <a className="button primary settings-action" href="/api/google-drive/auth">Conectează Google Drive</a>
            ) : (
              <>
                <p className="storage-notice" role="status">
                  {driveStatus?.membershipCheckFailed
                    ? "Aplicația nu poate citi apartenența în organization_members. Rulează din nou migrarea actualizată 202611270001_user_workspaces.sql; aceasta configurează atât politica RLS, cât și permisiunile SELECT necesare."
                    : driveStatus?.authenticated === false
                      ? "Sesiunea MY CONTROL nu este autentificată. Intră din nou în cont și reîncearcă."
                      : driveStatus?.configured && !driveStatus.workspace
                        ? `Spațiul de lucru nu este găsit pentru ${driveStatus.authEmail ?? "contul autentificat"}. Verifică dacă interogarea SQL a folosit exact același email. Dacă da, verifică migrarea în proiectul Supabase configurat în aplicație.`
                        : "Conectarea nu este activată încă de administratorul aplicației. După configurare, vei putea adăuga contul Google urmând pașii de mai sus."}
                </p>
                <button className="button primary settings-action" type="button" disabled>
                  {driveStatus?.configured ? "Spațiu de lucru indisponibil" : "Google Drive indisponibil"}
                </button>
              </>
            )}
          </div>
        </section>
      ) : (
        <>
          <section className="toolbar">
            <div className="search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Caută..." aria-label="Caută" /></div>
            <button className="button secondary"><SlidersHorizontal size={16} /> Filtre</button>
          </section>
          {storageMessage && <p className="storage-notice" role="status">Datele nu sunt sincronizate cu Google Drive: {storageMessage}</p>}
          {params.module === "finances" ? (
            visibleTransactions.length === 0 ? (
              <section className="card module-empty"><button type="button" className="empty-state-icon" onClick={() => setTransactionModal(true)} aria-label="Adaugă prima tranzacție"><Plus size={22} /></button><h2>Încă nu există tranzacții</h2><p>Înregistrați veniturile, cheltuielile și transferurile cu detalii complete.</p></section>
            ) : (
              <section className="card record-list">
                {visibleTransactions.map((item) => (
                  <details className="record-details" key={item.id}>
                    <summary className="record-row">
                      <div><strong>{item.description} · {item.amount.toLocaleString("ro-RO")} {item.currency}</strong><span>{item.type} · {item.scope} · {item.category} · {item.date}</span></div>
                      <span className="record-summary-action">Detalii</span>
                    </summary>
                    <div className="record-expanded">
                      <div><span>Sumă raportată</span><strong>{item.converted_amount.toLocaleString("ro-RO")} MDL (curs {item.exchange_rate})</strong></div>
                      <div><span>Cont</span><strong>{item.type === "transfer" ? `${item.from_account ?? ""} → ${item.to_account ?? ""}` : item.account}</strong></div>
                      <div><span>Stare plată</span><strong>{item.payment_status ?? "achitată"}</strong></div>
                      {item.related_client && <div><span>Client</span><strong>{item.related_client}</strong></div>}
                      {item.related_project && <div><span>Proiect</span><strong>{item.related_project}</strong></div>}
                      {item.reference_number && <div><span>Referință</span><strong>{item.reference_number}</strong></div>}
                      {item.tax_amount !== undefined && <div><span>Taxe</span><strong>{item.tax_amount} {item.currency}</strong></div>}
                      {item.notes && <div className="full-width"><span>Note</span><strong>{item.notes}</strong></div>}
                      {item.attachment_name && <div className="full-width"><span>Document</span><strong>{item.attachment_name}</strong></div>}
                    </div>
                  </details>
                ))}
              </section>
            )
          ) : visibleRecords.length === 0 ? (
            <section className="card module-empty"><button type="button" className="empty-state-icon" onClick={() => setRecordModal(true)} aria-label={`Adaugă: ${config.action}`}><Plus size={22} /></button><h2>Încă nu există înregistrări</h2><p>Utilizați butonul de mai sus pentru a crea prima înregistrare în această secțiune.</p></section>
          ) : (
            <section className="card record-list">
              {visibleRecords.map((record) => (
                <details className="record-details" key={record.id}>
                  <summary className="record-row">
                    <div><strong>{record.title}</strong><span>{record.detail || "Fără detalii"} · Creat: {record.date}</span></div>
                    <span className="record-summary-action">Detalii</span>
                  </summary>
                  <div className="record-expanded">
                    {Object.entries(record.fields ?? {}).filter(([, value]) => value).map(([key, value]) => (
                      <div key={key}><span>{config.fields?.find((field) => field.key === key)?.label ?? key}</span><strong>{value}</strong></div>
                    ))}
                    {["goals", "planning", "habits"].includes(params.module) && (() => {
                      const logs = record.tracking ?? [];
                      const minutes = logs.reduce((total, log) => total + log.durationMinutes, 0);
                      const completed = logs.filter((log) => ["Realizat", "Finalizat", "Parțial"].includes(log.status)).length;
                      const current = Number(record.fields?.current_value ?? 0);
                      const target = Number(record.fields?.target_value ?? 0);
                      const progress = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
                      return (
                        <div className="tracking-panel full-width">
                          <div className="tracking-summary">
                            <strong>{params.module === "goals" ? `Progres: ${current}${target ? ` / ${target} (${progress}%)` : ""}` : `${completed} înregistrări · ${Math.floor(minutes / 60)} h ${minutes % 60} min`}</strong>
                            {params.module === "habits" && <span>{new Set(logs.filter((log) => log.status === "Realizat").map((log) => log.date)).size} zile realizate</span>}
                            <button type="button" className="button secondary" onClick={() => setTrackingRecordId(trackingRecordId === record.id ? null : record.id)}>
                              {trackingRecordId === record.id ? "Închide jurnalul" : params.module === "goals" ? "Înregistrează progres" : params.module === "habits" ? "Înregistrează obiceiul" : "Înregistrează sesiune"}
                            </button>
                          </div>
                          {trackingRecordId === record.id && (
                            <form className="tracking-form" onSubmit={(event) => saveTracking(event, record)}>
                              <label>Data<input type="date" value={trackingDate} onChange={(event) => setTrackingDate(event.target.value)} required /></label>
                              {params.module === "goals" ? (
                                <label>Progres realizat acum<input type="number" min="0.01" step="any" value={trackingAmount} onChange={(event) => setTrackingAmount(event.target.value)} placeholder="Ex. 2 sau 10%" required /></label>
                              ) : (
                                <label>Rezultat<select value={trackingStatus} onChange={(event) => setTrackingStatus(event.target.value)} required>
                                  {params.module === "habits" ? <><option value="">Alegeți...</option><option>Realizat</option><option>Parțial</option><option>Sărit</option></> : <><option value="">Alegeți...</option><option>Finalizat</option><option>Parțial</option><option>Amânat</option></>}
                                </select></label>
                              )}
                              <label>Durată (minute)<input type="number" min="0" step="1" value={trackingDuration} onChange={(event) => setTrackingDuration(event.target.value)} placeholder="Opțional" /></label>
                              <label className="full-width">Observații<textarea rows={2} value={trackingNote} onChange={(event) => setTrackingNote(event.target.value)} placeholder="Ce ai făcut? Ce a rămas? Cum a mers?" /></label>
                              <button type="submit" className="button primary">Salvează progresul</button>
                            </form>
                          )}
                          {logs.length > 0 && (
                            <div className="tracking-history">
                              <strong>Istoric ({logs.length})</strong>
                              {[...logs].reverse().map((log) => (
                                <div className="tracking-entry" key={log.id}>
                                  <span>{log.date}</span>
                                  <strong>{log.status}{log.amount !== undefined ? ` · +${log.amount}` : ""}{log.durationMinutes ? ` · ${log.durationMinutes} min` : ""}</strong>
                                  {log.note && <span>{log.note}</span>}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                    <button className="text-button" onClick={() => deleteRecord(record.id)}>Șterge înregistrarea</button>
                  </div>
                </details>
              ))}
            </section>
          )}
        </>
      )}

      {recordModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <form className="modal-card detail-modal" onSubmit={saveRecord}>
            <div className="modal-header">
              <div><p className="eyebrow">ÎNREGISTRARE NOUĂ</p><h2>{config.action}</h2></div>
              <button type="button" className="icon-button" onClick={() => setRecordModal(false)} aria-label="Închide">×</button>
            </div>
            {(config.fields ?? []).map((field) => (
              <label className={`dynamic-field ${field.full ? "full-width" : ""}`} key={field.key}>
                {field.label}{field.required && <span className="required-mark"> *</span>}
                {field.type === "select" ? (
                  <select required={field.required} value={fieldValues[field.key] ?? ""} onChange={(event) => setFieldValues({ ...fieldValues, [field.key]: event.target.value })}>
                    <option value="">Selectați...</option>{field.options?.map((option) => <option key={option}>{option}</option>)}
                  </select>
                ) : field.type === "textarea" ? (
                  <textarea rows={3} required={field.required} value={fieldValues[field.key] ?? ""} onChange={(event) => setFieldValues({ ...fieldValues, [field.key]: event.target.value })} placeholder={field.placeholder} />
                ) : field.type === "file" ? (
                  <input type="file" onChange={(event) => setFieldValues({ ...fieldValues, [field.key]: event.target.files?.[0]?.name ?? "" })} />
                ) : (
                  <input type={field.type ?? "text"} value={fieldValues[field.key] ?? ""} onChange={(event) => setFieldValues({ ...fieldValues, [field.key]: event.target.value })} placeholder={field.placeholder} required={field.required} />
                )}
              </label>
            ))}
            {params.module === "documents" && <p className="file-hint full-width">În această versiune se salvează numele fișierului. Încărcarea în Google Drive va fi activată separat.</p>}
            <div className="modal-actions">
              <button type="button" className="button secondary" onClick={() => setRecordModal(false)}>Anulează</button>
              <button type="submit" className="button primary">Salvează</button>
            </div>
          </form>
        </div>
      )}
      <TransactionModal open={transactionModal} onClose={() => setTransactionModal(false)} onSave={saveTransaction} />
    </div>
  );
}
