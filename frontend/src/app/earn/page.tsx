'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useWallet } from '@/lib/wallet-context';
import { offersAPI } from '@/lib/api';
import { BETA_MODE, BETA_WARNINGS } from '@/lib/config';

// BETA: Mock offers for demo mode
const MOCK_OFFERS = [
  {
    id: 'demo-1',
    title: 'Complete a Quick Survey',
    description: 'Answer questions about your shopping preferences. Takes about 2 minutes.',
    category: 'survey',
    payoutUser: 50,
    iconUrl: '📋',
    requirements: 'Complete all questions honestly',
    isMock: true,
  },
  {
    id: 'demo-2',
    title: 'Download & Try App',
    description: 'Install our partner app and use it for 5 minutes. Free to use.',
    category: 'app_install',
    payoutUser: 100,
    iconUrl: '📱',
    requirements: 'Keep app installed for 24 hours',
    isMock: true,
  },
  {
    id: 'demo-3',
    title: 'Watch Sponsored Video',
    description: 'Watch a 30-second video from our sponsor. Simple and quick.',
    category: 'video',
    payoutUser: 25,
    iconUrl: '🎬',
    requirements: 'Watch full video without skipping',
    isMock: true,
  },
  {
    id: 'demo-4',
    title: 'Sign Up for Newsletter',
    description: 'Subscribe to our partner newsletter. You can unsubscribe anytime.',
    category: 'signup',
    payoutUser: 30,
    iconUrl: '✉️',
    requirements: 'Use valid email, verify subscription',
    isMock: true,
  },
  {
    id: 'demo-5',
    title: 'Rate & Review Product',
    description: 'Give honest feedback about a product you\'ve used.',
    category: 'review',
    payoutUser: 75,
    iconUrl: '⭐',
    requirements: 'Minimum 50 words review',
    isMock: true,
  },
];

interface Offer {
  id: string;
  title: string;
  description?: string;
  category?: string;
  payoutUser: number;
  iconUrl?: string;
  requirements?: string;
  isMock?: boolean;
}

export default function EarnPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { wallet, refresh: refreshWallet, addDemoCredits } = useWallet();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [completedOffers, setCompletedOffers] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadOffers();
    // Load completed offers from localStorage
    const completed = localStorage.getItem('completedDemoOffers');
    if (completed) {
      setCompletedOffers(new Set(JSON.parse(completed)));
    }
  }, []);

  const loadOffers = async () => {
    try {
      // Try to load real offers from API
      const response = await offersAPI.getAll({ limit: 20 }).catch(() => null);
      
      if (response?.offers && response.offers.length > 0) {
        setOffers([...MOCK_OFFERS, ...response.offers.map((o: any) => ({
          ...o,
          payoutUser: parseFloat(o.payoutUser),
        }))]);
      } else {
        // Use only mock offers for beta mode
        setOffers(MOCK_OFFERS);
      }
    } catch (error) {
      setOffers(MOCK_OFFERS);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartOffer = (offer: Offer) => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    setSelectedOffer(offer);
  };

  const handleCompleteDemo = async () => {
    if (!selectedOffer) return;
    
    setIsProcessing(true);
    
    // Simulate offer completion delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Mark as completed
    const newCompleted = new Set(completedOffers);
    newCompleted.add(selectedOffer.id);
    setCompletedOffers(newCompleted);
    localStorage.setItem('completedDemoOffers', JSON.stringify([...newCompleted]));
    
    // Add demo credits locally (since this is demo mode)
    if (selectedOffer.isMock) {
      addDemoCredits(selectedOffer.payoutUser);
    }
    
    // Refresh wallet (in real system this would be updated via postback)
    await refreshWallet();
    
    setIsProcessing(false);
    setSelectedOffer(null);
  };

  const filteredOffers = filter === 'all' 
    ? offers 
    : offers.filter(o => o.category === filter);

  const categories = ['all', 'survey', 'app_install', 'video', 'signup', 'review'];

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
            {isAuthenticated ? (
              <div className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
                <span className="text-yellow-400">💰</span>
                <span className="text-white font-semibold">
                  {wallet?.creditsBalance.toFixed(0) || 0} credits
                </span>
              </div>
            ) : (
              <Link
                href="/login"
                className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-lg hover:opacity-90 transition"
              >
                Login
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Beta Notice */}
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-8">
          <div className="flex items-start gap-3">
            <span className="text-2xl">🧪</span>
            <div>
              <h3 className="text-yellow-400 font-semibold">Beta Mode - Demo Rewards</h3>
              <p className="text-yellow-400/70 text-sm">
                These are simulated offers for testing. In production, you'll complete real sponsored actions 
                from our CPA network partners. Credits earned here are for demonstration only.
              </p>
            </div>
          </div>
        </div>

        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">🎯 Earn Credits</h1>
            <p className="text-white/60">
              Complete sponsored actions to earn credits. You receive 70% of every payout.
            </p>
          </div>
          <div className="mt-4 md:mt-0 bg-white/10 rounded-lg px-4 py-2">
            <span className="text-white/60 text-sm">Your Balance: </span>
            <span className="text-yellow-400 font-bold text-lg">
              {wallet?.creditsBalance.toFixed(0) || 0} credits
            </span>
          </div>
        </div>

        {/* How It Works */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white/5 rounded-lg p-4 border border-white/10 text-center">
            <div className="text-2xl mb-2">1️⃣</div>
            <p className="text-white/80 text-sm">Choose an offer</p>
          </div>
          <div className="bg-white/5 rounded-lg p-4 border border-white/10 text-center">
            <div className="text-2xl mb-2">2️⃣</div>
            <p className="text-white/80 text-sm">Complete the action</p>
          </div>
          <div className="bg-white/5 rounded-lg p-4 border border-white/10 text-center">
            <div className="text-2xl mb-2">3️⃣</div>
            <p className="text-white/80 text-sm">Get verified</p>
          </div>
          <div className="bg-white/5 rounded-lg p-4 border border-white/10 text-center">
            <div className="text-2xl mb-2">4️⃣</div>
            <p className="text-white/80 text-sm">Receive credits!</p>
          </div>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap gap-2 mb-6">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                filter === cat
                  ? 'bg-purple-500 text-white'
                  : 'bg-white/10 text-white/60 hover:text-white'
              }`}
            >
              {cat === 'all' ? 'All Offers' : 
               cat === 'app_install' ? 'App Installs' :
               cat.charAt(0).toUpperCase() + cat.slice(1) + 's'}
            </button>
          ))}
        </div>

        {/* Offers Grid */}
        {isLoading ? (
          <div className="text-center py-16">
            <div className="text-white/60">Loading offers...</div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredOffers.map((offer) => {
              const isCompleted = completedOffers.has(offer.id);
              return (
                <div
                  key={offer.id}
                  className={`bg-white/5 backdrop-blur rounded-xl p-6 border transition ${
                    isCompleted 
                      ? 'border-green-500/30 opacity-60' 
                      : 'border-white/10 hover:border-purple-500/50'
                  }`}
                >
                  {offer.isMock && (
                    <span className="inline-block bg-yellow-500/20 text-yellow-400 text-xs px-2 py-1 rounded mb-3">
                      Demo
                    </span>
                  )}
                  <div className="flex items-start justify-between mb-4">
                    <span className="text-3xl">{offer.iconUrl || '🎁'}</span>
                    <div className="text-right">
                      <p className="text-green-400 font-bold text-xl">+{offer.payoutUser}</p>
                      <p className="text-white/40 text-xs">credits</p>
                    </div>
                  </div>
                  <h3 className="text-white font-semibold mb-2">{offer.title}</h3>
                  <p className="text-white/60 text-sm mb-4">{offer.description}</p>
                  {offer.requirements && (
                    <p className="text-white/40 text-xs mb-4 flex items-center gap-1">
                      ℹ️ {offer.requirements}
                    </p>
                  )}
                  <button
                    onClick={() => handleStartOffer(offer)}
                    disabled={isCompleted}
                    className={`w-full py-2 rounded-lg font-medium transition ${
                      isCompleted
                        ? 'bg-green-500/20 text-green-400 cursor-not-allowed'
                        : 'bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:opacity-90'
                    }`}
                  >
                    {isCompleted ? '✓ Completed' : 'Start Offer'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Important Notice */}
        <div className="mt-12 bg-white/5 rounded-xl p-6 border border-white/10">
          <h3 className="text-white font-bold mb-4">📢 Important Information</h3>
          <ul className="space-y-2 text-white/60 text-sm">
            <li>• Credits are awarded after offer completion is verified (usually within 24 hours)</li>
            <li>• You receive 70% of the advertiser payout as credits</li>
            <li>• Each offer can only be completed once per user</li>
            <li>• Fraudulent completions will result in account suspension</li>
            <li>• Use credits to boost marketplace listings or withdraw to your account</li>
          </ul>
        </div>
      </main>

      {/* Offer Modal */}
      {selectedOffer && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-2xl p-8 max-w-md w-full border border-white/20">
            <div className="text-center mb-6">
              <span className="text-5xl">{selectedOffer.iconUrl || '🎁'}</span>
            </div>
            <h2 className="text-2xl font-bold text-white text-center mb-2">
              {selectedOffer.title}
            </h2>
            <p className="text-white/60 text-center mb-6">{selectedOffer.description}</p>
            
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 mb-6 text-center">
              <p className="text-green-400 text-sm">Reward</p>
              <p className="text-3xl font-bold text-green-400">+{selectedOffer.payoutUser} credits</p>
            </div>

            {selectedOffer.requirements && (
              <div className="bg-white/5 rounded-lg p-4 mb-6">
                <p className="text-white/80 text-sm font-medium mb-1">Requirements:</p>
                <p className="text-white/60 text-sm">{selectedOffer.requirements}</p>
              </div>
            )}

            {selectedOffer.isMock && (
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 mb-6">
                <p className="text-yellow-400 text-xs text-center">
                  This is a demo offer. Click "Complete Demo" to simulate completion.
                </p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setSelectedOffer(null)}
                className="flex-1 bg-white/10 text-white py-3 rounded-lg font-medium hover:bg-white/20 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleCompleteDemo}
                disabled={isProcessing}
                className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 text-white py-3 rounded-lg font-medium hover:opacity-90 transition disabled:opacity-50"
              >
                {isProcessing ? 'Processing...' : selectedOffer.isMock ? 'Complete Demo' : 'Start Offer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
