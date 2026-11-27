"use client";

import { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowDownRight, ArrowUpRight, CalendarClock, CircleDollarSign, FolderKanban, UserRound } from "lucide-react";
import { TransactionModal } from "@/components/transaction-modal";
import type { Transaction } from "@/lib/types";
import { loadRows, saveRows } from "@/lib/data-storage";

const chartData = [
  { name: "Ian", personal: 0, business: 0 },
  { name: "Feb", personal: 0, business: 0 },
  { name: "Mar", personal: 0, business: 0 },
  { name: "Apr", personal: 0, business: 0 },
  { name: "Mai", personal: 0, business: 0 },
  { name: "Iun", personal: 0, business: 0 },
];

function Metric({ label, value, icon: Icon, tone }: { label: string; value: string; icon: typeof CircleDollarSign; tone: "green" | "blue" | "amber" | "red" }) {
  return (
    <div className="metric-card">
      <div className={`metric-icon ${tone}`}><Icon size={19} /></div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [storageMessage, setStorageMessage] = useState<string | null>(null);

  useEffect(() => {
    loadRows<Transaction>("finances", "my-control-transactions").then(({ rows, cloud, message }) => {
      setTransactions(rows);
      setStorageMessage(cloud ? null : message ?? "Datele sunt salvate doar pe acest dispozitiv.");
    });
  }, []);

  function saveTransaction(transaction: Transaction) {
    const next = [transaction, ...transactions];
    setTransactions(next);
    void saveRows("finances", "my-control-transactions", next).then(({ cloud, message }) => setStorageMessage(cloud ? null : message ?? "Salvat local pe acest dispozitiv."));
    setModalOpen(false);
  }

  const totals = useMemo(() => {
    const income = transactions.filter((item) => item.type === "income").reduce((sum, item) => sum + item.converted_amount, 0);
    const expenses = transactions.filter((item) => item.type === "expense").reduce((sum, item) => sum + item.converted_amount, 0);
    return { income, expenses, profit: income - expenses };
  }, [transactions]);

  function exportTransactions() {
    const csv = ["Data,Descriere,Tip,Suma,Moneda,Categorie",
      ...transactions.map((item) => [item.date, item.description, item.type, item.amount, item.currency, item.category].join(",")),
    ].join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = "my-control-tranzactii.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">17 NOIEMBRIE 2026</p>
          <h1>Bună dimineața, Cristi</h1>
        </div>
        <div className="header-actions">
          <button className="button secondary" onClick={exportTransactions} disabled={!transactions.length}>Exportează</button>
          <button type="button" className="button primary" onClick={() => setModalOpen(true)}>+ Adaugă tranzacție</button>
        </div>
      </header>
      {storageMessage && <p className="storage-notice" role="status">Datele nu sunt sincronizate cu Google Drive: {storageMessage}</p>}

      <section className="filter-row" aria-label="Filtre dashboard">
        <button className="filter">Nov 1 – Nov 17 <span>⌄</span></button>
        <button className="filter">Toate conturile <span>⌄</span></button>
        <button className="filter">MDL <span>⌄</span></button>
      </section>

      <section className="metrics-grid">
        <Metric label="Venituri totale" value={`${totals.income.toLocaleString("ro-RO")} MDL`} icon={ArrowUpRight} tone="green" />
        <Metric label="Cheltuieli totale" value={`${totals.expenses.toLocaleString("ro-RO")} MDL`} icon={ArrowDownRight} tone="red" />
        <Metric label="Profit net" value={`${totals.profit.toLocaleString("ro-RO")} MDL`} icon={CircleDollarSign} tone="blue" />
        <Metric label="Proiecte active" value="0" icon={FolderKanban} tone="amber" />
      </section>

      <section className="dashboard-grid">
        <div className="card chart-card">
          <div className="card-header">
            <div><span>PERFORMANȚĂ</span><h2>Evoluția lunară</h2></div>
            <button className="filter compact">6 luni <span>⌄</span></button>
          </div>
          {chartData.every((item) => item.personal === 0 && item.business === 0) ? (
            <div className="chart-empty">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0ee" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#8a918d", fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: "#8a918d", fontSize: 12 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="business" stroke="#1f6a4a" fill="#e7f1eb" strokeWidth={2} />
                  <Area type="monotone" dataKey="personal" stroke="#7c8c85" fill="#f1f3f2" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : null}
          <div className="empty-chart-message">Adaugă prima tranzacție pentru a vedea evoluția</div>
        </div>

        <div className="card">
          <div className="card-header"><div><span>SUMAR</span><h2>Astăzi</h2></div></div>
          <div className="today-list">
            <div><CalendarClock size={18} /><div><strong>Nicio sarcină programată</strong><span>Planifică-ți ziua</span></div></div>
            <div><UserRound size={18} /><div><strong>Nicio înștiințare</strong><span>Urmează o perioadă liniștită</span></div></div>
          </div>
        </div>
      </section>

      <section className="empty-state card">
        <div className="empty-state-icon"><FolderKanban size={24} /></div>
        <div><h2>Începeți să folosiți MY CONTROL</h2><p>Adăugați un cont, apoi înregistrați prima tranzacție personală sau de afaceri.</p></div>
        <button className="button secondary">Configurează conturile</button>
      </section>
      {transactions.length > 0 && (
        <section className="card transaction-list">
          <div className="card-header"><div><span>RECENTE</span><h2>Ultimele tranzacții</h2></div></div>
          {transactions.slice(0, 8).map((item) => (
            <div className="transaction-row" key={item.id}>
              <div><strong>{item.description}</strong><span>{item.category} · {item.scope === "personal" ? "Personal" : "Afacere"} · {item.date}</span></div>
              <strong className={item.type === "income" ? "amount-positive" : "amount-negative"}>
                {item.type === "income" ? "+" : item.type === "expense" ? "-" : ""}{item.amount.toLocaleString("ro-RO")} {item.currency}
              </strong>
            </div>
          ))}
        </section>
      )}
      <TransactionModal open={modalOpen} onClose={() => setModalOpen(false)} onSave={saveTransaction} />
    </div>
  );
}
