import type { PaymentProviderType } from '@/types/marketplace';

/**
 * Payment Provider Abstraction Layer for LEM Finance Engine.
 * Live customer collection and split payouts MUST ONLY be enabled after
 * formal onboarding, KYC verification, and legal/commercial review with
 * Razorpay Route or Cashfree Easy Split.
 * Never simulates live money movement as real settled funds.
 */
export interface CommissionSplit {
  grossAmount: number;
  platformFeePercent: number;
  platformFeeAmount: number;
  solverNetAmount: number;
}

export function calculateCommissionSplit(
  grossAmount: number,
  platformFeePercent = 10
): CommissionSplit {
  const safeGross = Math.max(0, Number.isFinite(grossAmount) ? grossAmount : 0);
  const safePct = Math.min(50, Math.max(0, Number.isFinite(platformFeePercent) ? platformFeePercent : 10));
  const platformFeeAmount = Math.round(safeGross * (safePct / 100) * 100) / 100;
  const solverNetAmount = Math.round((safeGross - platformFeeAmount) * 100) / 100;

  return {
    grossAmount: safeGross,
    platformFeePercent: safePct,
    platformFeeAmount,
    solverNetAmount,
  };
}

export interface PaymentProviderMetadata {
  id: PaymentProviderType;
  label: string;
  liveEnabled: boolean;
  settlementModel: string;
  complianceNotice: string;
}

export const PAYMENT_PROVIDERS: Record<PaymentProviderType, PaymentProviderMetadata> = {
  sandbox: {
    id: 'sandbox',
    label: 'LEM Non-Live Ledger (Pre-Integration Mode)',
    liveEnabled: false,
    settlementModel: 'Tracks milestone payment obligations, commissions, and eligibility states without moving real funds.',
    complianceNotice: 'No live payment gateway connected. Activate Razorpay Route or Cashfree Easy Split server webhooks before live collection.',
  },
  razorpay_route: {
    id: 'razorpay_route',
    label: 'Razorpay Route (Marketplace Split)',
    liveEnabled: false,
    settlementModel: 'Customer payment -> linked solver account transfers with delayed settlement hold until milestone acceptance.',
    complianceNotice: 'Requires server-side Edge Function webhook verification, Route activation, and solver linked-account KYC.',
  },
  cashfree_easysplit: {
    id: 'cashfree_easysplit',
    label: 'Cashfree Easy Split',
    liveEnabled: false,
    settlementModel: 'Marketplace collection with automated commission deduction, vendor settlement, and refund adjustments.',
    complianceNotice: 'Requires Cashfree merchant onboarding, vendor KYC, and signed webhook reconciliation.',
  },
};

export function getActivePaymentProvider(): PaymentProviderMetadata {
  const configured = (import.meta.env.VITE_PAYMENT_PROVIDER as PaymentProviderType | undefined) ?? 'sandbox';
  return PAYMENT_PROVIDERS[configured] ?? PAYMENT_PROVIDERS.sandbox;
}
