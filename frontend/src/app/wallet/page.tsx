'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useWallet } from '@/lib/wallet-context';
import { walletAPI } from '@/lib/api';
import { BETA_MODE, BETA_WARNINGS, ALLOW_REAL_WITHDRAWALS, MIN_WITHDRAWAL_AMOUNT } from '@/lib/config';

interface Transaction {
  id: string;
  type: 'CREDIT' | 'DEBIT' | 'WITHDRAWAL' | 'PURCHASE' | 'REFUND';
  amount: number;
  balanceAfter: number;
  description: string;
  status: string;
  createdAt: string;
}

interface Withdrawal {
  id: string;
  amount: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
}

export default function WalletPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { wallet, isLoading: walletLoading, refresh: refreshWallet } = useWallet();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [activeTab, setActiveTab] = useState<'transactions' | 'withdraw'>('transactions');
  const [isLoading, setIsLoading] = useState(true);

  // Withdraw form state
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('jazzcash');
  const [paymentDetails, setPaymentDetails] = useState('');
  const [withdrawError, setWithdrawError] = useState('');
  const [withdrawSuccess, setWithdrawSuccess] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
      return;
    }

    if (isAuthenticated) {
      loadWalletData();
    }
  }, [isAuthenticated, authLoading, router]);

  const loadWalletData = async () => {
    try {
      const [txRes, wdRes] = await Promise.all([
        walletAPI.getTransactions(1, 20),
        walletAPI.getWithdrawals(1, 10),
      ]);

      if (txRes?.transactions) {
        setTransactions(txRes.transactions.map((tx: any) => ({
          ...tx,
          amount: parseFloat(tx.amount),
          balanceAfter: parseFloat(tx.balanceAfter),
        })));
      }
      if (wdRes?.withdrawals) {
        setWithdrawals(wdRes.withdrawals.map((wd: any) => ({
          ...wd,
          amount: parseFloat(wd.amount),
        })));
      }
    } catch (error) {
      console.error('Failed to load wallet data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawError('');
    setWithdrawSuccess(false);

    // BETA: Block withdrawals in beta mode
    if (BETA_MODE || !ALLOW_REAL_WITHDRAWALS) {
      setWithdrawError(BETA_WARNINGS.withdrawal);
      return;
    }

    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount < MIN_WITHDRAWAL_AMOUNT) {
      setWithdrawError(`Minimum withdrawal amount is ${MIN_WITHDRAWAL_AMOUNT} credits`);
      return;
    }

    if (!wallet || amount > wallet.creditsBalance) {
      setWithdrawError('Insufficient balance');
      return;
    }

    if (!paymentDetails.trim()) {
      setWithdrawError('Please provide payment details');
      return;
    }

    setIsWithdrawing(true);
    try {
      await walletAPI.withdraw({
        amount,
        paymentMethod,
        paymentDetails: { accountNumber: paymentDetails },
      });
      setWithdrawSuccess(true);
      setWithdrawAmount('');
      setPaymentDetails('');
      refreshWallet();
      loadWalletData();
    } catch (err: any) {
      setWithdrawError(err.message || 'Withdrawal failed. Please try again.');
    } finally {
      setIsWithdrawing(false);
    }
  };

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'CREDIT': return '💰';
      case 'DEBIT': return '💸';
      case 'WITHDRAWAL': return '🏦';
      case 'PURCHASE': return '🛒';
      case 'REFUND': return '↩️';
      default: return '📝';
    }
  };

  const getTransactionColor = (type: string) => {
    switch (type) {
      case 'CREDIT':
      case 'REFUND':
        return 'text-green-400';
      case 'DEBIT':
      case 'WITHDRAWAL':
      case 'PURCHASE':
        return 'text-red-400';
      default:
        return 'text-white';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <header className="border-b border-white/10 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/" className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            RewardsMarket
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/dashboard" className="text-white/80 hover:text-white transition">
              Dashboard
            </Link>
            <Link href="/marketplace" className="text-white/80 hover:text-white transition">
              Marketplace
            </Link>
            <Link href="/earn" className="text-white/80 hover:text-white transition">
              Earn
            </Link>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-white mb-8">💳 My Wallet</h1>

        {/* BETA Warning */}
        {BETA_MODE && (
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-6">
            <div className="flex items-start gap-3">
              <span className="text-2xl">🧪</span>
              <div>
                <h3 className="text-yellow-400 font-semibold">Beta Mode - Demo Credits</h3>
                <p className="text-yellow-400/70 text-sm">{BETA_WARNINGS.general}</p>
              </div>
            </div>
          </div>
        )}

        {/* Balance Cards */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-xl p-6 border border-purple-500/30">
            <p className="text-white/60 text-sm mb-1">Available Balance</p>
            <p className="text-4xl font-bold text-white">
              {walletLoading ? '...' : wallet?.creditsBalance.toFixed(0) || 0}
            </p>
            <p className="text-white/40 text-sm">{BETA_MODE ? 'demo credits' : 'credits'}</p>
          </div>

          <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10">
            <p className="text-white/60 text-sm mb-1">Pending</p>
            <p className="text-3xl font-bold text-yellow-400">
              {walletLoading ? '...' : wallet?.pendingBalance.toFixed(0) || 0}
            </p>
            <p className="text-white/40 text-sm">awaiting confirmation</p>
          </div>

          <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10">
            <p className="text-white/60 text-sm mb-1">Total Earned</p>
            <p className="text-3xl font-bold text-green-400">
              {walletLoading ? '...' : wallet?.lifetimeEarned.toFixed(0) || 0}
            </p>
            <p className="text-white/40 text-sm">lifetime</p>
          </div>

          <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10">
            <p className="text-white/60 text-sm mb-1">Withdrawn</p>
            <p className="text-3xl font-bold text-blue-400">
              {walletLoading ? '...' : wallet?.lifetimeWithdrawn.toFixed(0) || 0}
            </p>
            <p className="text-white/40 text-sm">total</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setActiveTab('transactions')}
            className={`px-6 py-2 rounded-lg font-medium transition ${
              activeTab === 'transactions'
                ? 'bg-purple-500 text-white'
                : 'bg-white/10 text-white/60 hover:text-white'
            }`}
          >
            Transaction History
          </button>
          <button
            onClick={() => setActiveTab('withdraw')}
            className={`px-6 py-2 rounded-lg font-medium transition ${
              activeTab === 'withdraw'
                ? 'bg-purple-500 text-white'
                : 'bg-white/10 text-white/60 hover:text-white'
            }`}
          >
            Withdraw Credits
          </button>
        </div>

        {/* Transaction History Tab */}
        {activeTab === 'transactions' && (
          <div className="bg-white/5 backdrop-blur rounded-xl border border-white/10 overflow-hidden">
            {isLoading ? (
              <div className="p-8 text-center text-white/60">Loading transactions...</div>
            ) : transactions.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-white/60 mb-4">No transactions yet</p>
                <Link
                  href="/earn"
                  className="inline-block bg-purple-500/20 text-purple-400 px-4 py-2 rounded-lg hover:bg-purple-500/30 transition"
                >
                  Start earning credits →
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-white/10">
                {transactions.map((tx) => (
                  <div key={tx.id} className="p-4 flex justify-between items-center hover:bg-white/5">
                    <div className="flex items-center gap-4">
                      <span className="text-2xl">{getTransactionIcon(tx.type)}</span>
                      <div>
                        <p className="text-white font-medium">{tx.description || tx.type}</p>
                        <p className="text-white/40 text-sm">
                          {new Date(tx.createdAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold ${getTransactionColor(tx.type)}`}>
                        {tx.type === 'CREDIT' || tx.type === 'REFUND' ? '+' : '-'}
                        {tx.amount.toFixed(0)} credits
                      </p>
                      <p className="text-white/40 text-sm">
                        Balance: {tx.balanceAfter.toFixed(0)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Withdraw Tab */}
        {activeTab === 'withdraw' && (
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10">
              <h2 className="text-xl font-bold text-white mb-4">Request Withdrawal</h2>

              {withdrawSuccess && (
                <div className="bg-green-500/20 border border-green-500/50 text-green-200 px-4 py-3 rounded-lg mb-6">
                  Withdrawal request submitted! It will be reviewed within 24-48 hours.
                </div>
              )}

              {withdrawError && (
                <div className="bg-red-500/20 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg mb-6">
                  {withdrawError}
                </div>
              )}

              <form onSubmit={handleWithdraw} className="space-y-4">
                <div>
                  <label className="block text-white/80 text-sm font-medium mb-2">
                    Amount (credits)
                  </label>
                  <input
                    type="number"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    min="100"
                    max={wallet?.creditsBalance || 0}
                    className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-purple-400 transition"
                    placeholder="Minimum 100 credits"
                    required
                  />
                </div>

                <div>
                  <label className="block text-white/80 text-sm font-medium mb-2">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white focus:outline-none focus:border-purple-400 transition"
                  >
                    <option value="jazzcash">JazzCash</option>
                    <option value="easypaisa">Easypaisa</option>
                    <option value="bank">Bank Transfer</option>
                    <option value="paypal">PayPal</option>
                  </select>
                </div>

                <div>
                  <label className="block text-white/80 text-sm font-medium mb-2">
                    Account Number / Email
                  </label>
                  <input
                    type="text"
                    value={paymentDetails}
                    onChange={(e) => setPaymentDetails(e.target.value)}
                    className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-purple-400 transition"
                    placeholder="Enter your account number or email"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isWithdrawing || !wallet || wallet.creditsBalance < 100}
                  className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white py-3 rounded-lg font-semibold hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isWithdrawing ? 'Processing...' : 'Request Withdrawal'}
                </button>
              </form>
            </div>

            <div className="space-y-6">
              {/* Withdrawal Rules */}
              <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10">
                <h3 className="text-lg font-bold text-white mb-4">📋 Withdrawal Rules</h3>
                <ul className="space-y-2 text-white/60 text-sm">
                  <li>• Minimum withdrawal: 100 credits</li>
                  <li>• Processing time: 24-48 hours</li>
                  <li>• Email verification required</li>
                  <li>• Manual review for amounts over 1000 credits</li>
                  <li>• 1 credit = Rs. 1 (approx.)</li>
                </ul>
              </div>

              {/* Recent Withdrawals */}
              <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10">
                <h3 className="text-lg font-bold text-white mb-4">Recent Withdrawals</h3>
                {withdrawals.length === 0 ? (
                  <p className="text-white/40 text-sm">No withdrawal requests yet</p>
                ) : (
                  <div className="space-y-3">
                    {withdrawals.map((wd) => (
                      <div key={wd.id} className="flex justify-between items-center">
                        <div>
                          <p className="text-white">{wd.amount} credits</p>
                          <p className="text-white/40 text-xs">
                            {new Date(wd.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          wd.status === 'COMPLETED' ? 'bg-green-500/20 text-green-400' :
                          wd.status === 'PENDING' ? 'bg-yellow-500/20 text-yellow-400' :
                          wd.status === 'REJECTED' ? 'bg-red-500/20 text-red-400' :
                          'bg-blue-500/20 text-blue-400'
                        }`}>
                          {wd.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
