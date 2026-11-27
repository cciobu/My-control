"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { Scope, Transaction } from "@/lib/types";

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (transaction: Transaction) => void;
}

const initialDate = new Date().toISOString().slice(0, 10);

export function TransactionModal({ open, onClose, onSave }: Props) {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<Transaction["type"]>("expense");
  const [scope, setScope] = useState<Scope>("personal");
  const [currency, setCurrency] = useState("MDL");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState(initialDate);
  const [exchangeRate, setExchangeRate] = useState("1");
  const [account, setAccount] = useState("");
  const [fromAccount, setFromAccount] = useState("");
  const [toAccount, setToAccount] = useState("");
  const [client, setClient] = useState("");
  const [project, setProject] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("paid");
  const [reference, setReference] = useState("");
  const [taxAmount, setTaxAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [attachmentName, setAttachmentName] = useState("");

  if (!open) return null;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const numericAmount = Number(amount);
    const numericRate = Number(exchangeRate);
    const numericTax = Number(taxAmount || 0);
    if (!description.trim() || !category.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0 || !Number.isFinite(numericRate) || numericRate <= 0 || numericTax < 0) return;

    onSave({
      id: crypto.randomUUID(),
      scope,
      type,
      description: description.trim(),
      amount: numericAmount,
      currency,
      exchange_rate: numericRate,
      converted_amount: numericAmount * numericRate,
      date,
      category: category.trim(),
      account: type === "transfer" ? fromAccount : account,
      from_account: type === "transfer" ? fromAccount : undefined,
      to_account: type === "transfer" ? toAccount : undefined,
      related_client: client.trim() || undefined,
      related_project: project.trim() || undefined,
      payment_status: paymentStatus,
      reference_number: reference.trim() || undefined,
      tax_amount: numericTax || undefined,
      notes: notes.trim() || undefined,
      attachment_name: attachmentName || undefined,
    });
    setDescription("");
    setAmount("");
    setCategory("");
    setNotes("");
    setReference("");
    setTaxAmount("");
    setClient("");
    setProject("");
    setAttachmentName("");
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="transaction-title">
      <form className="modal-card" onSubmit={submit}>
        <div className="modal-header">
          <div><p className="eyebrow">TRANZACȚIE NOUĂ</p><h2 id="transaction-title">Detalii tranzacție</h2></div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Închide"><X size={18} /></button>
        </div>

        <section className="form-section">
          <h3>Informații principale</h3>
          <div className="form-grid">
            <label>Descriere<input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Ex. Chirie birou - noiembrie" required /></label>
            <label>Tip tranzacție<select value={type} onChange={(event) => setType(event.target.value as Transaction["type"])}><option value="income">Venit</option><option value="expense">Cheltuială</option><option value="transfer">Transfer între conturi</option><option value="refund">Restituire</option></select></label>
            <label>Sumă<input type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} required /></label>
            <label>Monedă<select value={currency} onChange={(event) => setCurrency(event.target.value)}><option>MDL</option><option>EUR</option><option>USD</option><option>RON</option></select></label>
            <label>Dată tranzacției<input type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label>
            <label>Categorie<input value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Ex. Materiale, salariu, utilități" required /></label>
            <label>Tip fonduri<select value={scope} onChange={(event) => setScope(event.target.value as Scope)}><option value="personal">Personal</option><option value="business">Afacere</option></select></label>
            {type === "transfer" ? (
              <>
                <label>Cont sursă<input value={fromAccount} onChange={(event) => setFromAccount(event.target.value)} placeholder="Ex. Cont curent" required /></label>
                <label>Cont destinație<input value={toAccount} onChange={(event) => setToAccount(event.target.value)} placeholder="Ex. Economii" required /></label>
              </>
            ) : (
              <label>Cont<input value={account} onChange={(event) => setAccount(event.target.value)} placeholder="Ex. Cont bancar, numerar" required /></label>
            )}
          </div>
        </section>

        <section className="form-section">
          <h3>Conversie și evidență</h3>
          <div className="form-grid">
            <label>Curs de schimb către MDL<input type="number" min="0.000001" step="0.000001" value={exchangeRate} onChange={(event) => setExchangeRate(event.target.value)} required /></label>
            <label>Sumă raportată (MDL)<input value={(Number(amount || 0) * Number(exchangeRate || 0)).toLocaleString("ro-RO", { maximumFractionDigits: 2 })} readOnly /></label>
            <label>Stare plată<select value={paymentStatus} onChange={(event) => setPaymentStatus(event.target.value)}><option value="paid">Achitată / încasată</option><option value="pending">În așteptare</option><option value="partial">Parțial achitată</option><option value="overdue">Restantă</option></select></label>
            <label>Număr factură / referință<input value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Opțional" /></label>
            <label>Taxe incluse<input type="number" min="0" step="0.01" value={taxAmount} onChange={(event) => setTaxAmount(event.target.value)} placeholder="0.00" /></label>
            {scope === "business" && <label>Client asociat<input value={client} onChange={(event) => setClient(event.target.value)} placeholder="Nume client (opțional)" /></label>}
            {scope === "business" && <label>Proiect asociat<input value={project} onChange={(event) => setProject(event.target.value)} placeholder="Nume proiect (opțional)" /></label>}
            <label className="full-width">Chitanță / document<input type="file" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" onChange={(event) => setAttachmentName(event.target.files?.[0]?.name ?? "")} /></label>
            <label className="full-width">Note<textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} placeholder="Detalii suplimentare, condiții, observații..." /></label>
          </div>
        </section>

        {attachmentName && <p className="file-hint">Fișier selectat: {attachmentName} — atașarea efectivă va fi disponibilă după configurarea stocării.</p>}
        <div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Anulează</button><button type="submit" className="button primary">Salvează tranzacția</button></div>
      </form>
    </div>
  );
}
