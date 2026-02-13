'use client';

import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { useWallet } from '@/lib/wallet-context';

export default function Home() {
  const { isAuthenticated, user } = useAuth();
  const { wallet } = useWallet();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <header className="border-b border-white/10 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            RewardsMarket
          </h1>
          <nav className="flex items-center gap-4">
            <Link href="/marketplace" className="text-white/80 hover:text-white transition">
              Marketplace
            </Link>
            <Link href="/earn" className="text-white/80 hover:text-white transition">
              Earn
            </Link>
            {isAuthenticated ? (
              <>
                <div className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
                  <span className="text-yellow-400">💰</span>
                  <span className="text-white font-semibold">
                    {wallet?.creditsBalance.toFixed(0) || 0} credits
                  </span>
                </div>
                <Link
                  href="/dashboard"
                  className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-lg hover:opacity-90 transition"
                >
                  Dashboard
                </Link>
              </>
            ) : (
              <>
                <Link href="/login" className="text-white/80 hover:text-white transition">
                  Login
                </Link>
                <Link
                  href="/register"
                  className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-lg hover:opacity-90 transition"
                >
                  Get Started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 py-24 text-center">
        <h2 className="text-5xl md:text-7xl font-bold text-white mb-6">
          Earn Credits.
          <br />
          <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent">
            Boost Your Listings.
          </span>
        </h2>
        <p className="text-xl text-white/70 max-w-2xl mx-auto mb-8">
          Complete sponsored actions to earn credits, then use them to feature your marketplace listings
          and reach more buyers.
        </p>
        <div className="flex justify-center gap-4">
          <Link
            href="/earn"
            className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-8 py-4 rounded-xl text-lg font-semibold hover:opacity-90 transition shadow-lg shadow-purple-500/25"
          >
            Start Earning →
          </Link>
          <Link
            href="/marketplace"
            className="bg-white/10 backdrop-blur text-white px-8 py-4 rounded-xl text-lg font-semibold hover:bg-white/20 transition border border-white/20"
          >
            Browse Marketplace
          </Link>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <h3 className="text-3xl font-bold text-white text-center mb-12">How It Works</h3>
        <div className="grid md:grid-cols-3 gap-8">
          <div className="bg-white/5 backdrop-blur rounded-2xl p-8 border border-white/10">
            <div className="text-4xl mb-4">🎯</div>
            <h4 className="text-xl font-semibold text-white mb-2">Complete Offers</h4>
            <p className="text-white/60">
              Browse available sponsored actions like surveys, app installs, and signups. Complete them to earn credits.
            </p>
          </div>
          <div className="bg-white/5 backdrop-blur rounded-2xl p-8 border border-white/10">
            <div className="text-4xl mb-4">💰</div>
            <h4 className="text-xl font-semibold text-white mb-2">Earn 70%</h4>
            <p className="text-white/60">
              You receive 70% of the advertiser payout as credits. Transparent and fair reward splitting.
            </p>
          </div>
          <div className="bg-white/5 backdrop-blur rounded-2xl p-8 border border-white/10">
            <div className="text-4xl mb-4">🚀</div>
            <h4 className="text-xl font-semibold text-white mb-2">Boost Listings</h4>
            <p className="text-white/60">
              Use your credits to feature marketplace listings, increase visibility, or withdraw to your account.
            </p>
          </div>
        </div>
      </section>

      {/* Trust Section */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-3xl p-12 border border-white/10 text-center">
          <h3 className="text-3xl font-bold text-white mb-4">🔒 Safe & Transparent</h3>
          <p className="text-white/70 max-w-2xl mx-auto mb-8">
            No misleading claims. No policy violations. Just legitimate CPA offers from trusted networks
            with clear reward rules and fraud protection.
          </p>
          <div className="flex justify-center gap-8 text-white/60">
            <div>✓ No AdSense clicks</div>
            <div>✓ No get-rich-quick</div>
            <div>✓ 100% CPA-based</div>
            <div>✓ Anti-fraud protection</div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 mt-16">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <h5 className="font-semibold text-white mb-4">RewardsMarket</h5>
              <p className="text-white/60 text-sm">
                Earn credits through sponsored actions and boost your marketplace presence.
              </p>
            </div>
            <div>
              <h5 className="font-semibold text-white mb-4">Platform</h5>
              <ul className="space-y-2 text-white/60 text-sm">
                <li><Link href="/earn" className="hover:text-white">Earn</Link></li>
                <li><Link href="/marketplace" className="hover:text-white">Marketplace</Link></li>
                <li><Link href="/dashboard" className="hover:text-white">Dashboard</Link></li>
              </ul>
            </div>
            <div>
              <h5 className="font-semibold text-white mb-4">Legal</h5>
              <ul className="space-y-2 text-white/60 text-sm">
                <li><Link href="/terms" className="hover:text-white">Terms of Service</Link></li>
                <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
                <li><Link href="/disclaimer" className="hover:text-white">Rewards Disclaimer</Link></li>
              </ul>
            </div>
            <div>
              <h5 className="font-semibold text-white mb-4">Support</h5>
              <ul className="space-y-2 text-white/60 text-sm">
                <li><Link href="/faq" className="hover:text-white">FAQ</Link></li>
                <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-white/10 mt-8 pt-8 text-center text-white/40 text-sm">
            © 2026 RewardsMarket. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
