export type Scope = "personal" | "business";

export interface Transaction {
  id: string;
  scope: Scope;
  type: "income" | "expense" | "transfer" | "refund";
  description: string;
  amount: number;
  currency: string;
  exchange_rate: number;
  converted_amount: number;
  date: string;
  category: string;
  account: string;
  from_account?: string;
  to_account?: string;
  related_client?: string;
  related_project?: string;
  payment_status?: string;
  reference_number?: string;
  tax_amount?: number;
  attachment_name?: string;
  notes?: string;
}
