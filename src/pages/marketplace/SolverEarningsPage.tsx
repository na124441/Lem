import React, { useCallback, useEffect, useState } from 'react';
import { Banknote, ShieldCheck, Star } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  fetchFinanceForUser,
  fetchMyPayoutAccount,
  fetchReputationReviewsForUser,
  saveMyPayoutAccount,
} from '@/services/ecosystemService';
import { getActivePaymentProvider } from '@/services/paymentProvider';
import { formatDateShort } from '@/lib/utils';
import type {
  FinancialTransaction,
  PayoutAccount,
  ReputationReview,
  SettlementRecord,
} from '@/types/marketplace';
import { Badge, Button, Card, FieldLabel, inputBaseClass } from '@/components/ui/Primitives';

export function SolverEarningsPage() {
  const { profile } = useAuth();
  const provider = getActivePaymentProvider();

  const [payoutAccount, setPayoutAccount] = useState<PayoutAccount | null>(null);
  const [settlements, setSettlements] = useState<SettlementRecord[]>([]);
  const [transactions, setTransactions] = useState<FinancialTransaction[]>([]);
  const [reviews, setReviews] = useState<ReputationReview[]>([]);

  const [holderName, setHolderName] = useState('');
  const [bankName, setBankName] = useState('');
  const [last4, setLast4] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [upiId, setUpiId] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!profile) return;
    const [acct, fin, revs] = await Promise.all([
      fetchMyPayoutAccount(profile.id),
      fetchFinanceForUser(),
      fetchReputationReviewsForUser(profile.id),
    ]);
    setPayoutAccount(acct);
    if (acct) {
      setHolderName(acct.account_holder_name);
      setBankName(acct.bank_name ?? '');
      setLast4(acct.account_last4 ?? '');
      setIfsc(acct.ifsc_code ?? '');
      setUpiId(acct.upi_id ?? '');
    }
    setSettlements(fin.settlements);
    setTransactions(fin.transactions);
    setReviews(revs);
  }, [profile]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      await saveMyPayoutAccount(profile.id, {
        account_holder_name: holderName,
        bank_name: bankName,
        account_last4: last4,
        ifsc_code: ifsc,
        upi_id: upiId,
      });
      await load();
      setSavedMsg('Payout details saved for KYC verification.');
    } finally {
      setSaving(false);
    }
  };

  const eligibleTotal = settlements
    .filter((s) => s.eligibility_status === 'Eligible')
    .reduce((sum, s) => sum + Number(s.net_payable || 0), 0);
  const releasedTotal = settlements
    .filter((s) => s.payout_status === 'Completed')
    .reduce((sum, s) => sum + Number(s.net_payable || 0), 0);
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((a, r) => a + Number(r.overall_rating), 0) / reviews.length).toFixed(1)
      : '—';

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">Solver Earnings, Payout KYC &amp; Reputation</h1>
          <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
            Milestone settlements unlock only after Problem Pitcher &amp; LEM QA Final Acceptance.
          </p>
        </div>
        <Badge variant="warning">{provider.label}</Badge>
      </div>

      <Card className="border-[#FACC15]/40 bg-[#FACC15]/10 text-xs">
        <strong>Payment Infrastructure Status:</strong> {provider.complianceNotice}
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card tone="mint">
          <div className="text-xs font-bold text-[#111310]/80">Eligible for Settlement</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[#111310]">
            ₹{eligibleTotal.toLocaleString('en-IN')}
          </div>
        </Card>
        <Card tone="lime">
          <div className="text-xs font-bold text-[#111310]/80">Reconciled Payouts</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[#111310]">
            ₹{releasedTotal.toLocaleString('en-IN')}
          </div>
        </Card>
        <Card tone="white">
          <div className="text-xs font-bold text-zinc-600">Reputation Rating</div>
          <div className="mt-2 flex items-center gap-1.5 text-2xl font-bold text-[#111310] tabular-nums">
            <Star className="h-5 w-5 fill-[#CCF033] text-[#111310]" />
            {avgRating} <span className="text-xs font-normal">({reviews.length})</span>
          </div>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Payout KYC Account */}
        <Card className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Banknote className="h-4 w-4 text-[#CCF033]" />
              Settlement Bank / KYC Profile
            </div>
            <Badge variant={payoutAccount?.kyc_status === 'Verified' ? 'lime' : 'warning'}>
              {payoutAccount?.kyc_status ?? 'Not Submitted'}
            </Badge>
          </div>

          {savedMsg && (
            <div className="rounded-xl bg-[#CBE6D4] px-3 py-2 text-xs font-bold text-[#111310]">
              {savedMsg}
            </div>
          )}

          <form onSubmit={handleSaveAccount} className="space-y-3">
            <div>
              <FieldLabel required>Account Holder Name</FieldLabel>
              <input
                type="text"
                required
                className={inputBaseClass}
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel>Bank Name</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Account Last 4 Digits</FieldLabel>
                <input
                  type="text"
                  maxLength={4}
                  className={inputBaseClass}
                  placeholder="1234"
                  value={last4}
                  onChange={(e) => setLast4(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>IFSC Code</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  placeholder="HDFC0000123"
                  value={ifsc}
                  onChange={(e) => setIfsc(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>UPI ID (Optional)</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  placeholder="name@bank"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                />
              </div>
            </div>
            <Button type="submit" size="sm" variant="accent" disabled={saving}>
              {saving ? 'Saving...' : 'Save Settlement Details'}
            </Button>
          </form>
        </Card>

        {/* Settlement Schedule & Reputation */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="space-y-3">
            <h2 className="text-sm font-bold">Milestone Settlement Ledger ({settlements.length})</h2>
            {settlements.length === 0 ? (
              <p className="text-xs text-zinc-500">
                No milestone settlement obligations yet. Settlements appear once a ContractFlow
                agreement is initialized.
              </p>
            ) : (
              <div className="space-y-2">
                {settlements.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-black/10 p-3 text-xs dark:border-white/10"
                  >
                    <div>
                      <div className="font-bold tabular-nums">
                        Net Payable: ₹{Number(s.net_payable).toLocaleString('en-IN')}
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        Gross ₹{Number(s.gross_amount).toLocaleString('en-IN')} · LEM Fee ₹
                        {Number(s.commission_amount).toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      <Badge variant={s.eligibility_status === 'Eligible' ? 'mint' : 'neutral'}>
                        {s.eligibility_status}
                      </Badge>
                      <Badge variant={s.payout_status === 'Completed' ? 'lime' : 'warning'}>
                        {s.payout_status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold">
              <ShieldCheck className="h-4 w-4 text-[#CBE6D4]" />
              Verified Project Reviews ({reviews.length})
            </div>
            {reviews.length === 0 ? (
              <p className="text-xs text-zinc-500">
                Reviews appear here after completed ContractFlow projects are evaluated.
              </p>
            ) : (
              <div className="space-y-2">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-2xl border border-black/10 p-3 text-xs space-y-1.5 dark:border-white/10"
                  >
                    <div className="flex items-center justify-between">
                      <Badge variant="lime">{rev.overall_rating} / 5</Badge>
                      <span className="text-[11px] text-zinc-500">
                        {formatDateShort(rev.created_at)}
                      </span>
                    </div>
                    {rev.review_text && <p>{rev.review_text}</p>}
                    <div className="flex flex-wrap gap-1.5 text-[10px]">
                      {Object.entries(rev.dimensions ?? {}).map(([k, v]) => (
                        <Badge key={k} variant="neutral">
                          {k.replace(/_/g, ' ')}: {v}/5
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {transactions.length > 0 && (
            <Card className="space-y-2">
              <h3 className="text-sm font-bold">Transactions ({transactions.length})</h3>
              {transactions.map((tx) => (
                <div key={tx.id} className="flex justify-between text-xs">
                  <span>
                    {tx.transaction_type} · {formatDateShort(tx.created_at)}
                  </span>
                  <span className="font-bold">
                    ₹{Number(tx.amount).toLocaleString('en-IN')} ({tx.status})
                  </span>
                </div>
              ))}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
