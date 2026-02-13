'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useWallet } from '@/lib/wallet-context';
import { rewardsAPI, listingsAPI, authAPI } from '@/lib/api';
import { BETA_MODE, BETA_WARNINGS } from '@/lib/config';

interface RewardStats {
  totalCompleted: number;
  totalApproved: number;
  totalPending: number;
  pendingRewards: number;
  pendingEarnings: number;
  totalEarned: number;
}

interface Listing {
  id: string;
  title: string;
  price: number;
  status: string;
  views: number;
  createdAt: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading, logout } = useAuth();
  const { wallet, isLoading: walletLoading, refresh: refreshWallet } = useWallet();
  const [stats, setStats] = useState<RewardStats | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [emailMessage, setEmailMessage] = useState('');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
      return;
    }

    if (isAuthenticated) {
      loadDashboardData();
    }
  }, [isAuthenticated, authLoading, router]);

  const loadDashboardData = async () => {
    try {
      const [statsRes, listingsRes] = await Promise.all([
        rewardsAPI.getStats().catch(() => null),
        listingsAPI.getMy(1, 5).catch(() => ({ listings: [] })),
      ]);

      if (statsRes) setStats(statsRes);
      
      // BETA: Merge with demo listings from localStorage
      let allListings = listingsRes?.listings || [];
      if (BETA_MODE) {
        const demoListings = JSON.parse(localStorage.getItem('demo_listings') || '[]');
        allListings = [...demoListings.slice(0, 5), ...allListings];
      }
      
      setListings(allListings.slice(0, 5)); // Show only 5 recent
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      
      // BETA: Load demo listings if API fails
      if (BETA_MODE) {
        const demoListings = JSON.parse(localStorage.getItem('demo_listings') || '[]');
        setListings(demoListings.slice(0, 5));
      }
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user?.id) return;
    
    setResendingEmail(true);
    setEmailMessage('');
    
    try {
      await authAPI.resendVerification(user.id);
      setEmailMessage('Verification email sent! Please check your inbox.');
    } catch (error: any) {
      setEmailMessage(error.message || 'Failed to send email. Please try again.');
    } finally {
      setResendingEmail(false);
    }
  };

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <header className="border-b border-white/10 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/" className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            RewardsMarket
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/marketplace" className="text-white/80 hover:text-white transition">
              Marketplace
            </Link>
            <Link href="/earn" className="text-white/80 hover:text-white transition">
              Earn
            </Link>
            <div className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
              <span className="text-yellow-400">💰</span>
              <span className="text-white font-semibold">
                {wallet?.creditsBalance.toFixed(0) || 0} credits
              </span>
            </div>
            <button
              onClick={logout}
              className="text-white/60 hover:text-white transition"
            >
              Logout
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* BETA Warning Banner */}
        {BETA_MODE && (
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-6">
            <div className="flex items-start gap-3">
              <span className="text-2xl">🧪</span>
              <div>
                <h3 className="text-yellow-400 font-semibold">Beta Mode Active</h3>
                <p className="text-yellow-400/70 text-sm">{BETA_WARNINGS.general}</p>
              </div>
            </div>
          </div>
        )}

        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            Welcome back, {user?.firstName || 'User'}!
          </h1>
          <p className="text-white/60">Here's your account overview</p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10">
            <p className="text-white/60 text-sm mb-1">Available Credits</p>
            <p className="text-3xl font-bold text-white">
              {walletLoading ? '...' : wallet?.creditsBalance.toFixed(0) || 0}
            </p>
            <Link href="/wallet" className="text-purple-400 text-sm hover:underline">
              View wallet →
            </Link>
          </div>

          <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10">
            <p className="text-white/60 text-sm mb-1">Pending Credits</p>
            <p className="text-3xl font-bold text-yellow-400">
              {walletLoading ? '...' : wallet?.pendingBalance.toFixed(0) || 0}
            </p>
            <p className="text-white/40 text-sm">Awaiting confirmation</p>
          </div>

          <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10">
            <p className="text-white/60 text-sm mb-1">Lifetime Earned</p>
            <p className="text-3xl font-bold text-green-400">
              {walletLoading ? '...' : wallet?.lifetimeEarned.toFixed(0) || 0}
            </p>
            <p className="text-white/40 text-sm">Total credits earned</p>
          </div>

          <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10">
            <p className="text-white/60 text-sm mb-1">Offers Completed</p>
            <p className="text-3xl font-bold text-purple-400">
              {isLoadingData ? '...' : stats?.totalCompleted || 0}
            </p>
            {stats && stats.totalPending > 0 && (
              <p className="text-white/40 text-sm">
                {stats.totalApproved} approved • {stats.totalPending} pending
              </p>
            )}
            <Link href="/earn" className="text-purple-400 text-sm hover:underline">
              Find offers →
            </Link>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-3 gap-4 mb-8">
          <Link
            href="/earn"
            className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl p-6 hover:opacity-90 transition"
          >
            <h3 className="text-xl font-bold text-white mb-2">🎯 Earn Credits</h3>
            <p className="text-white/80">Complete sponsored actions to earn credits</p>
          </Link>

          <Link
            href="/create-listing"
            className="bg-white/10 backdrop-blur rounded-xl p-6 border border-white/20 hover:bg-white/15 transition"
          >
            <h3 className="text-xl font-bold text-white mb-2">📦 Create Listing</h3>
            <p className="text-white/60">Sell items in the marketplace</p>
          </Link>

          <Link
            href="/wallet"
            className="bg-white/10 backdrop-blur rounded-xl p-6 border border-white/20 hover:bg-white/15 transition"
          >
            <h3 className="text-xl font-bold text-white mb-2">💳 Manage Wallet</h3>
            <p className="text-white/60">View transactions and withdraw</p>
          </Link>
        </div>

        {/* Recent Activity */}
        <div className="grid md:grid-cols-2 gap-8">
          {/* My Listings */}
          <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-white">My Listings</h2>
              <Link href="/my-listings" className="text-purple-400 text-sm hover:underline">
                View all →
              </Link>
            </div>
            {listings.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-white/60 mb-4">No listings yet</p>
                <Link
                  href="/create-listing"
                  className="inline-block bg-purple-500/20 text-purple-400 px-4 py-2 rounded-lg hover:bg-purple-500/30 transition"
                >
                  Create your first listing
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {listings.map((listing) => (
                  <div
                    key={listing.id}
                    className="flex justify-between items-center p-3 bg-white/5 rounded-lg"
                  >
                    <div>
                      <p className="text-white font-medium">{listing.title}</p>
                      <p className="text-white/60 text-sm">
                        Rs. {listing.price} • {listing.views} views
                      </p>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      listing.status === 'ACTIVE' ? 'bg-green-500/20 text-green-400' :
                      listing.status === 'SOLD' ? 'bg-blue-500/20 text-blue-400' :
                      'bg-white/10 text-white/60'
                    }`}>
                      {listing.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Account Status */}
          <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10">
            <h2 className="text-xl font-bold text-white mb-4">Account Status</h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-white/60">Email</span>
                <span className="text-white">{user?.email}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-white/60">Email Verified</span>
                <span className={user?.emailVerified ? 'text-green-400' : 'text-yellow-400'}>
                  {user?.emailVerified ? '✓ Verified' : '⚠ Pending'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-white/60">Account Type</span>
                <span className="text-purple-400">{user?.role || 'USER'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-white/60">Reward Split</span>
                <span className="text-green-400">70% (You) / 30% (Platform)</span>
              </div>
            </div>

            {!user?.emailVerified && (
              <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                <p className="text-yellow-400 text-sm mb-3">
                  Please verify your email to unlock all features including withdrawals.
                </p>
                {emailMessage && (
                  <p className={`text-sm mb-2 ${emailMessage.includes('sent') ? 'text-green-400' : 'text-red-400'}`}>
                    {emailMessage}
                  </p>
                )}
                <button
                  onClick={handleResendVerification}
                  disabled={resendingEmail}
                  className="bg-yellow-500 text-black px-4 py-2 rounded-lg hover:bg-yellow-400 transition disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                >
                  {resendingEmail ? 'Sending...' : 'Resend Verification Email'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Admin Link (if admin) */}
        {user?.role === 'ADMIN' && (
          <div className="mt-8">
            <Link
              href="/admin"
              className="inline-block bg-red-500/20 text-red-400 px-6 py-3 rounded-lg border border-red-500/30 hover:bg-red-500/30 transition"
            >
              🔐 Admin Dashboard
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
