import { useState, type FormEvent } from 'react';
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Clock, Landmark, ShieldCheck } from 'lucide-react';
import { INTEREST_TIERS, MEDIA_ASSETS, WEEKLY_ALLOWANCE } from '../data/constants';
import type { CharacterDoc, TransactionDoc } from '../types/domain';
import { formatCurrency, getBankInterestTier, type IstSnapshot } from '../utils/istTime';
import { ImageWithFallback } from './ImageWithFallback';

interface BankViewProps {
  character: CharacterDoc;
  transactions: TransactionDoc[];
  ist: IstSnapshot;
  onClaimDaily: () => Promise<void>;
  onTransfer: (direction: 'deposit' | 'withdraw', amount: number) => Promise<void>;
}

export function BankView({
  character,
  transactions,
  ist,
  onClaimDaily,
  onTransfer,
}: BankViewProps) {
  const [amount, setAmount] = useState('30');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const tier = getBankInterestTier(character.bankBalance);
  const claimedToday = character.lastDailyCheckInDateKey === ist.dateKey;
  const allowanceReceived = character.lastAllowanceWeekKey === ist.weekKey;
  const projectedPayout = Number(((character.bankBalance * tier.rate) / 100).toFixed(2));

  const handleAction = async (direction: 'deposit' | 'withdraw', e?: FormEvent) => {
    if (e) e.preventDefault();
    const num = Number(amount);
    if (Number.isNaN(num) || num <= 0) {
      setError('Enter a valid amount greater than $0.');
      return;
    }
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      await onTransfer(direction, num);
      setMessage(
        direction === 'deposit'
          ? `Deposited ${formatCurrency(num)} into Island Bank.`
          : `Withdrew ${formatCurrency(num)} to ${character.name}’s wallet.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transfer failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <section className="relative rounded-3xl overflow-hidden border border-[#DFE3D9] min-h-[200px] flex items-end">
        <ImageWithFallback
          src={MEDIA_ASSETS.bankAtrium}
          alt="Island Bank Atrium"
          className="absolute inset-0 w-full h-full object-cover"
          fallbackColor="#173F33"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D1E18]/92 via-[#0D1E18]/55 to-transparent" />
        <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
          <div>
            <p className="text-xs text-[#FCD34D] font-medium mb-1">Isla Veridian Cooperative Treasury</p>
            <h1 className="font-display text-3xl font-bold flex items-center gap-2.5">
              <Landmark className="w-7 h-7" />
              Island Bank & Daily Earnings
            </h1>
            <p className="text-sm text-white/80 mt-1">
              Tiered 10%–25% weekly interest for {character.name}. Synchronized to Island Standard Time (IST).
            </p>
          </div>
          <button
            type="button"
            onClick={onClaimDaily}
            disabled={claimedToday}
            className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] disabled:bg-white/20 disabled:text-white/75 text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <CheckCircle2 className="w-4 h-4" />
            {claimedToday ? 'Daily $1 Claimed' : 'Claim $1 Daily Check-In'}
          </button>
        </div>
      </section>

      {/* Balance KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DFE3D9] rounded-2xl p-5 space-y-1">
          <span className="text-xs text-[#52615A]">Wallet Balance</span>
          <div className="font-mono text-2xl font-bold text-[#13201B] tabular-nums">
            {formatCurrency(character.wallet)}
          </div>
          <span className="text-xs text-[#52615A]">Spendable cash</span>
        </div>

        <div className="bg-white border border-[#DFE3D9] rounded-2xl p-5 space-y-1">
          <span className="text-xs text-[#52615A]">Island Bank Balance</span>
          <div className="font-mono text-2xl font-bold text-[#0F766E] tabular-nums">
            {formatCurrency(character.bankBalance)}
          </div>
          <span className="text-xs text-[#52615A]">
            Next payout: ~{formatCurrency(projectedPayout)}/wk
          </span>
        </div>

        <div className="bg-white border border-[#DFE3D9] rounded-2xl p-5 space-y-1">
          <span className="text-xs text-[#52615A]">Active Interest Tier</span>
          <div className="font-mono text-2xl font-bold text-[#B45309] tabular-nums">
            {tier.rate}% / wk
          </div>
          <span className="text-xs text-[#52615A]">
            {tier.isMaxed
              ? 'Max 25% Interest Rate Unlocked'
              : `$${tier.dollarsToNext} more for +2% tier`}
          </span>
        </div>

        <div className="bg-white border border-[#DFE3D9] rounded-2xl p-5 space-y-1">
          <span className="text-xs text-[#52615A]">Weekly Allowance & Resets</span>
          <div className="font-mono text-xl font-bold text-[#13201B] tabular-nums">
            ${WEEKLY_ALLOWANCE} / wk
          </div>
          <div className="text-xs text-[#52615A] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>{allowanceReceived ? `Next in ${ist.weeklyResetIn}` : 'Ready'}</span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Transfer Form + Mandatory Weekly Login Rule */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#13201B]">Deposit & Withdraw</h2>
            <form onSubmit={(e) => handleAction('deposit', e)} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#52615A]">Amount (USD)</span>
                <input
                  type="number"
                  min={1}
                  step="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] focus:bg-white font-mono text-lg tabular-nums"
                />
              </label>

              <div className="flex flex-wrap gap-2">
                {['10', '30', '60', '240'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmount(preset)}
                    className="px-3 py-1.5 rounded-lg bg-[#ECEEE7] hover:bg-[#DFE3D9] text-xs font-mono font-medium cursor-pointer"
                  >
                    ${preset}
                  </button>
                ))}
              </div>

              {error ? <p className="text-sm text-[#B91C1C]">{error}</p> : null}
              {message ? <p className="text-sm text-[#15803D]">{message}</p> : null}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[48px] px-4 rounded-xl bg-[#173F33] hover:bg-[#0E261F] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <ArrowDownLeft className="w-4 h-4" /> Deposit
                </button>
                <button
                  type="button"
                  onClick={() => handleAction('withdraw')}
                  disabled={busy}
                  className="min-h-[48px] px-4 rounded-xl bg-[#ECEEE7] hover:bg-[#DFE3D9] text-[#13201B] font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <ArrowUpRight className="w-4 h-4" /> Withdraw
                </button>
              </div>
            </form>

            <div className="pt-4 border-t border-[#ECEEE7] flex items-start gap-2.5 text-xs text-[#52615A] leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
              <span>
                <strong>Mandatory Weekly Login Rule:</strong> Log in as {character.name} at least once per 7-day IST week ({ist.weekKey}) to earn weekly interest growth and payout. Daily check-in resets in {ist.dailyResetIn}.
              </span>
            </div>
          </div>

          <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#13201B]">Interest Rate Schedule</h2>
            <div className="divide-y divide-[#ECEEE7]">
              {INTEREST_TIERS.map((row) => (
                <div key={row.range} className="py-2 flex items-center justify-between text-sm">
                  <span className="font-mono text-[#52615A] tabular-nums">{row.range}</span>
                  <span className="font-mono font-semibold text-[#13201B] tabular-nums">{row.rate}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Ledger */}
        <div className="lg:col-span-7 bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#13201B]">Account Ledger</h2>
          <div className="divide-y divide-[#ECEEE7]">
            {transactions.length === 0 ? (
              <p className="text-sm text-[#52615A] py-4">No bank or wallet entries yet.</p>
            ) : (
              transactions.map((tx) => (
                <div key={tx.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <div className="font-medium text-[#13201B]">{tx.note}</div>
                    <div className="text-xs text-[#52615A] capitalize">{tx.kind.replace('_', ' ')}</div>
                  </div>
                  <span className={`font-mono font-semibold tabular-nums ${tx.amount >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
                    {tx.amount >= 0 ? '+' : ''}{formatCurrency(tx.amount)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
