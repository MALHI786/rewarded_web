'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { adminAPI } from '@/lib/api';

interface Withdrawal {
  id: string;
  amount: number;
  paymentMethod: string;
  paymentDetails: any;
  status: string;
  createdAt: string;
  processedAt?: string;
  adminNotes?: string;
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
  };
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export default function AdminWithdrawalsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
      return;
    }

    if (user && user.role !== 'ADMIN') {
      router.push('/dashboard');
      return;
    }

    if (isAuthenticated && user?.role === 'ADMIN') {
      loadWithdrawals();
    }
  }, [isAuthenticated, authLoading, user, router]);

  const loadWithdrawals = async (page = 1) => {
    setIsLoading(true);
    try {
      const response = await adminAPI.getWithdrawals(page, 20);
      setWithdrawals(response.withdrawals?.map((w: any) => ({
        ...w,
        amount: parseFloat(w.amount),
      })) || []);
      setPagination(response.pagination || null);
    } catch (error) {
      console.error('Failed to load withdrawals:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async (id: string) => {
    setProcessingId(id);
    try {
      await adminAPI.approveWithdrawal(id, 'Approved by admin');
      loadWithdrawals(pagination?.page || 1);
    } catch (error) {
      console.error('Failed to approve withdrawal:', error);
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id: string) => {
    const reason = prompt('Enter rejection reason:');
    if (!reason) return;
    
    setProcessingId(id);
    try {
      await adminAPI.rejectWithdrawal(id, reason);
      loadWithdrawals(pagination?.page || 1);
    } catch (error) {
      console.error('Failed to reject withdrawal:', error);
    } finally {
      setProcessingId(null);
    }
  };

  if (authLoading || !isAuthenticated || user?.role !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="border-b border-white/10 bg-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-2xl font-bold text-white">
              RewardsMarket
            </Link>
            <span className="bg-red-500 text-white text-xs px-2 py-1 rounded">ADMIN</span>
          </div>
        </div>
      </header>

      {/* Admin Nav */}
      <div className="bg-slate-800/50 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4">
          <nav className="flex gap-6 py-3">
            <Link href="/admin" className="text-white/60 hover:text-white transition">
              Overview
            </Link>
            <Link href="/admin/users" className="text-white/60 hover:text-white transition">
              Users
            </Link>
            <Link href="/admin/withdrawals" className="text-white font-medium border-b-2 border-purple-500 pb-2">
              Withdrawals
            </Link>
            <Link href="/admin/fraud" className="text-white/60 hover:text-white transition">
              Fraud Events
            </Link>
          </nav>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-white mb-6">💸 Withdrawal Requests</h1>

        {isLoading ? (
          <div className="text-center text-white/60 py-12">Loading withdrawals...</div>
        ) : withdrawals.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-5xl mb-4">✓</div>
            <p className="text-white/60">No pending withdrawals</p>
          </div>
        ) : (
          <>
            <div className="bg-slate-800 rounded-xl border border-white/10 overflow-hidden">
              <table className="w-full">
                <thead className="bg-slate-700">
                  <tr>
                    <th className="text-left text-white/60 text-sm font-medium px-4 py-3">User</th>
                    <th className="text-left text-white/60 text-sm font-medium px-4 py-3">Amount</th>
                    <th className="text-left text-white/60 text-sm font-medium px-4 py-3">Method</th>
                    <th className="text-left text-white/60 text-sm font-medium px-4 py-3">Details</th>
                    <th className="text-left text-white/60 text-sm font-medium px-4 py-3">Status</th>
                    <th className="text-left text-white/60 text-sm font-medium px-4 py-3">Requested</th>
                    <th className="text-left text-white/60 text-sm font-medium px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {withdrawals.map((w) => (
                    <tr key={w.id} className="hover:bg-slate-700/50">
                      <td className="px-4 py-3">
                        <p className="text-white font-medium">
                          {w.user.firstName} {w.user.lastName}
                        </p>
                        <p className="text-white/40 text-sm">{w.user.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-yellow-400 font-bold">{w.amount.toFixed(0)} credits</span>
                      </td>
                      <td className="px-4 py-3 text-white/60 uppercase text-sm">
                        {w.paymentMethod}
                      </td>
                      <td className="px-4 py-3 text-white/60 text-sm">
                        {w.paymentDetails?.accountNumber || 'N/A'}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          w.status === 'PENDING' ? 'bg-yellow-500/20 text-yellow-400' :
                          w.status === 'APPROVED' ? 'bg-blue-500/20 text-blue-400' :
                          w.status === 'COMPLETED' ? 'bg-green-500/20 text-green-400' :
                          'bg-red-500/20 text-red-400'
                        }`}>
                          {w.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-white/40 text-sm">
                        {new Date(w.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        {w.status === 'PENDING' && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleApprove(w.id)}
                              disabled={processingId === w.id}
                              className="px-3 py-1 bg-green-500/20 text-green-400 rounded text-sm hover:bg-green-500/30 transition disabled:opacity-50"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleReject(w.id)}
                              disabled={processingId === w.id}
                              className="px-3 py-1 bg-red-500/20 text-red-400 rounded text-sm hover:bg-red-500/30 transition disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination && pagination.pages > 1 && (
              <div className="flex justify-center gap-2 mt-6">
                {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => loadWithdrawals(page)}
                    className={`px-4 py-2 rounded-lg transition ${
                      pagination.page === page
                        ? 'bg-purple-500 text-white'
                        : 'bg-slate-800 text-white/60 hover:text-white'
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {/* Safety Notice */}
        <div className="mt-8 bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
          <h3 className="text-yellow-400 font-semibold mb-2">⚠️ Review Guidelines</h3>
          <ul className="text-yellow-400/70 text-sm space-y-1">
            <li>• Verify user account is legitimate and email is verified</li>
            <li>• Check for any fraud flags on the user account</li>
            <li>• Confirm credits were earned through valid offer completions</li>
            <li>• For large amounts (1000+ credits), perform manual verification</li>
          </ul>
        </div>
      </main>
    </div>
  );
}
