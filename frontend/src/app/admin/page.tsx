'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { adminAPI } from '@/lib/api';

interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  totalCreditsInCirculation: number;
  pendingWithdrawals: number;
  totalOffers: number;
  recentFraudEvents: number;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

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
      loadDashboard();
    }
  }, [isAuthenticated, authLoading, user, router]);

  const loadDashboard = async () => {
    try {
      const data = await adminAPI.getDashboard();
      setStats(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard');
    } finally {
      setIsLoading(false);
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
          <nav className="flex items-center gap-4">
            <Link href="/dashboard" className="text-white/80 hover:text-white transition">
              User Dashboard
            </Link>
          </nav>
        </div>
      </header>

      {/* Admin Nav */}
      <div className="bg-slate-800/50 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4">
          <nav className="flex gap-6 py-3">
            <Link href="/admin" className="text-white font-medium border-b-2 border-purple-500 pb-2">
              Overview
            </Link>
            <Link href="/admin/users" className="text-white/60 hover:text-white transition">
              Users
            </Link>
            <Link href="/admin/withdrawals" className="text-white/60 hover:text-white transition">
              Withdrawals
            </Link>
            <Link href="/admin/fraud" className="text-white/60 hover:text-white transition">
              Fraud Events
            </Link>
          </nav>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-white mb-8">🔐 Admin Dashboard</h1>

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="text-center text-white/60 py-12">Loading dashboard...</div>
        ) : (
          <>
            {/* Stats Grid */}
            <div className="grid md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
              <div className="bg-slate-800 rounded-xl p-6 border border-white/10">
                <p className="text-white/60 text-sm mb-1">Total Users</p>
                <p className="text-3xl font-bold text-white">{stats?.totalUsers || 0}</p>
              </div>
              <div className="bg-slate-800 rounded-xl p-6 border border-white/10">
                <p className="text-white/60 text-sm mb-1">Active Users</p>
                <p className="text-3xl font-bold text-green-400">{stats?.activeUsers || 0}</p>
              </div>
              <div className="bg-slate-800 rounded-xl p-6 border border-white/10">
                <p className="text-white/60 text-sm mb-1">Credits in Circulation</p>
                <p className="text-3xl font-bold text-yellow-400">{stats?.totalCreditsInCirculation || 0}</p>
              </div>
              <div className="bg-slate-800 rounded-xl p-6 border border-white/10">
                <p className="text-white/60 text-sm mb-1">Pending Withdrawals</p>
                <p className="text-3xl font-bold text-orange-400">{stats?.pendingWithdrawals || 0}</p>
              </div>
              <div className="bg-slate-800 rounded-xl p-6 border border-white/10">
                <p className="text-white/60 text-sm mb-1">Active Offers</p>
                <p className="text-3xl font-bold text-purple-400">{stats?.totalOffers || 0}</p>
              </div>
              <div className="bg-slate-800 rounded-xl p-6 border border-white/10">
                <p className="text-white/60 text-sm mb-1">Fraud Events (24h)</p>
                <p className="text-3xl font-bold text-red-400">{stats?.recentFraudEvents || 0}</p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link
                href="/admin/users"
                className="bg-slate-800 rounded-xl p-6 border border-white/10 hover:border-purple-500/50 transition"
              >
                <h3 className="text-xl font-bold text-white mb-2">👥 User Management</h3>
                <p className="text-white/60">View and manage user accounts</p>
              </Link>

              <Link
                href="/admin/withdrawals"
                className="bg-slate-800 rounded-xl p-6 border border-white/10 hover:border-purple-500/50 transition"
              >
                <h3 className="text-xl font-bold text-white mb-2">💸 Withdrawals</h3>
                <p className="text-white/60">Review pending withdrawal requests</p>
              </Link>

              <Link
                href="/admin/fraud"
                className="bg-slate-800 rounded-xl p-6 border border-white/10 hover:border-purple-500/50 transition"
              >
                <h3 className="text-xl font-bold text-white mb-2">🚨 Fraud Detection</h3>
                <p className="text-white/60">View fraud alerts and events</p>
              </Link>

              <Link
                href="/admin/offers"
                className="bg-slate-800 rounded-xl p-6 border border-white/10 hover:border-purple-500/50 transition"
              >
                <h3 className="text-xl font-bold text-white mb-2">🎯 Offers</h3>
                <p className="text-white/60">Manage CPA offers</p>
              </Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
