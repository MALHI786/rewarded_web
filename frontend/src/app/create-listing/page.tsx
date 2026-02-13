'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useWallet } from '@/lib/wallet-context';
import { listingsAPI } from '@/lib/api';
import { BETA_MODE, BETA_WARNINGS } from '@/lib/config';

interface PriceInfo {
  price: number;
  duration: number;
}

interface ListingPricing {
  feature: PriceInfo;
  boost: PriceInfo;
  urgent: PriceInfo;
}

export default function CreateListingPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const { wallet, refresh: refreshWallet } = useWallet();
  const [pricing, setPricing] = useState<ListingPricing>({
    feature: { price: 50, duration: 7 },
    boost: { price: 30, duration: 3 },
    urgent: { price: 20, duration: 1 }
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    category: 'other',
    city: '',
    phone: '',
    images: [] as string[],
    isFeatured: false,
    isUrgent: false,
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
      return;
    }

    // Load pricing
    listingsAPI.getPricing().then((p) => {
      if (p) setPricing(p);
    }).catch(() => {});
  }, [isAuthenticated, authLoading, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      setFormData({ ...formData, [name]: (e.target as HTMLInputElement).checked });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.title.trim()) {
      setError('Title is required');
      return;
    }

    if (!formData.price || parseFloat(formData.price) <= 0) {
      setError('Please enter a valid price');
      return;
    }

    // Check if user has enough credits for upgrades
    const upgradeCost = (formData.isFeatured ? pricing.feature.price : 0) + 
                        (formData.isUrgent ? pricing.urgent.price : 0);
    if (wallet && upgradeCost > wallet.creditsBalance) {
      setError(`Not enough credits for upgrades. You need ${upgradeCost} credits.`);
      return;
    }

    setIsLoading(true);
    try {
      await listingsAPI.create({
        title: formData.title.trim(),
        description: formData.description.trim(),
        price: parseFloat(formData.price),
        category: formData.category,
        city: formData.city.trim(),
        phone: formData.phone.trim(),
        images: formData.images,
        isFeatured: formData.isFeatured,
        isUrgent: formData.isUrgent,
      });

      refreshWallet();
      router.push('/dashboard');
    } catch (err: any) {
      // BETA: If API fails, save listing locally for demo
      if (BETA_MODE) {
        // Deduct credits for premium features in demo mode
        const upgradeCost = (formData.isFeatured ? pricing.feature.price : 0) + 
                            (formData.isUrgent ? pricing.urgent.price : 0);
        
        if (upgradeCost > 0) {
          const currentDemoCredits = parseFloat(localStorage.getItem('demo_wallet_credits') || '0');
          const newBalance = Math.max(0, currentDemoCredits - upgradeCost);
          localStorage.setItem('demo_wallet_credits', newBalance.toString());
        }

        const demoListings = JSON.parse(localStorage.getItem('demo_listings') || '[]');
        demoListings.push({
          id: `demo-${Date.now()}`,
          ...formData,
          price: parseFloat(formData.price),
          createdAt: new Date().toISOString(),
          userId: user?.id || 'demo-user',
          status: 'ACTIVE',
        });
        localStorage.setItem('demo_listings', JSON.stringify(demoListings));
        
        // Refresh wallet to show updated balance
        refreshWallet();
        setSuccess(true);
        setTimeout(() => router.push('/dashboard'), 2000);
        return;
      }
      
      // Better error message for auth issues
      if (err.message?.includes('Unauthorized') || err.message?.includes('401')) {
        setError('Session expired. Please log out and log in again.');
      } else {
        setError(err.message || 'Failed to create listing. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const categories = [
    { value: 'electronics', label: 'Electronics' },
    { value: 'vehicles', label: 'Vehicles' },
    { value: 'property', label: 'Property' },
    { value: 'furniture', label: 'Furniture' },
    { value: 'fashion', label: 'Fashion' },
    { value: 'services', label: 'Services' },
    { value: 'other', label: 'Other' },
  ];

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
            <Link href="/dashboard" className="text-white/80 hover:text-white transition">
              Dashboard
            </Link>
            <Link href="/marketplace" className="text-white/80 hover:text-white transition">
              Marketplace
            </Link>
            <div className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
              <span className="text-yellow-400">💰</span>
              <span className="text-white font-semibold">
                {wallet?.creditsBalance.toFixed(0) || 0}
              </span>
            </div>
          </nav>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-white mb-2">📦 Create New Listing</h1>
        <p className="text-white/60 mb-8">
          List your item for sale. Optionally use credits to boost visibility.
        </p>

        {/* BETA Warning */}
        {BETA_MODE && (
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-6">
            <div className="flex items-start gap-3">
              <span className="text-2xl">🧪</span>
              <div>
                <h3 className="text-yellow-400 font-semibold">Beta Mode</h3>
                <p className="text-yellow-400/70 text-sm">{BETA_WARNINGS.marketplace}</p>
              </div>
            </div>
          </div>
        )}

        {success && (
          <div className="bg-green-500/20 border border-green-500/50 text-green-200 px-4 py-3 rounded-lg mb-6">
            ✅ Listing created successfully! Redirecting to dashboard...
          </div>
        )}

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10">
            <h2 className="text-lg font-bold text-white mb-4">Basic Information</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-white/80 text-sm font-medium mb-2">
                  Title *
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  maxLength={100}
                  className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-purple-400 transition"
                  placeholder="What are you selling?"
                  required
                />
              </div>

              <div>
                <label className="block text-white/80 text-sm font-medium mb-2">
                  Description
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows={4}
                  maxLength={2000}
                  className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-purple-400 transition resize-none"
                  placeholder="Describe your item in detail..."
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-white/80 text-sm font-medium mb-2">
                    Price (Rs.) *
                  </label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleChange}
                    min="1"
                    className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-purple-400 transition"
                    placeholder="0"
                    required
                  />
                </div>

                <div>
                  <label className="block text-white/80 text-sm font-medium mb-2">
                    Category *
                  </label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white focus:outline-none focus:border-purple-400 transition"
                  >
                    {categories.map((cat) => (
                      <option key={cat.value} value={cat.value} className="bg-slate-800">
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-white/80 text-sm font-medium mb-2">
                    City
                  </label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-purple-400 transition"
                    placeholder="e.g., Karachi"
                  />
                </div>

                <div>
                  <label className="block text-white/80 text-sm font-medium mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-purple-400 transition"
                    placeholder="03XX-XXXXXXX"
                  />
                </div>
              </div>

              <div>
                <label className="block text-white/80 text-sm font-medium mb-2">
                  Images (URLs)
                </label>
                <input
                  type="text"
                  onChange={(e) => {
                    const urls = e.target.value.split(',').map(u => u.trim()).filter(u => u);
                    setFormData({ ...formData, images: urls });
                  }}
                  placeholder="Enter image URLs separated by commas"
                  className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-purple-400 transition"
                />
                <p className="text-white/40 text-xs mt-1">
                  Tip: Upload images to imgur.com or similar service, then paste URLs here
                </p>
              </div>
            </div>
          </div>

          {/* Boost Options */}
          <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10">
            <h2 className="text-lg font-bold text-white mb-4">🚀 Boost Your Listing (Optional)</h2>
            <p className="text-white/60 text-sm mb-4">
              Use your credits to get more visibility. Your balance:{' '}
              <span className="text-yellow-400 font-semibold">{wallet?.creditsBalance.toFixed(0) || 0} credits</span>
            </p>

            <div className="space-y-3">
              <label className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10 hover:border-purple-500/50 cursor-pointer transition">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    name="isFeatured"
                    checked={formData.isFeatured}
                    onChange={handleChange}
                    className="w-5 h-5 rounded border-white/20"
                  />
                  <div>
                    <span className="text-white font-medium">⭐ Featured Listing</span>
                    <p className="text-white/40 text-sm">Appears at the top of search results</p>
                  </div>
                </div>
                <span className="text-purple-400 font-semibold">{pricing.feature.price} credits</span>
              </label>

              <label className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10 hover:border-purple-500/50 cursor-pointer transition">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    name="isUrgent"
                    checked={formData.isUrgent}
                    onChange={handleChange}
                    className="w-5 h-5 rounded border-white/20"
                  />
                  <div>
                    <span className="text-white font-medium">🔥 Urgent Badge</span>
                    <p className="text-white/40 text-sm">Shows "Urgent" tag to attract quick buyers</p>
                  </div>
                </div>
                <span className="text-purple-400 font-semibold">{pricing.urgent.price} credits</span>
              </label>
            </div>

            {(formData.isFeatured || formData.isUrgent) && (
              <div className="mt-4 p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                <p className="text-purple-400 text-sm">
                  Total cost: <strong>{(formData.isFeatured ? pricing.feature.price : 0) + (formData.isUrgent ? pricing.urgent.price : 0)} credits</strong>
                </p>
              </div>
            )}
          </div>

          {/* Submit */}
          <div className="flex gap-4">
            <Link
              href="/dashboard"
              className="flex-1 bg-white/10 text-white py-3 rounded-lg font-medium text-center hover:bg-white/20 transition"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 text-white py-3 rounded-lg font-semibold hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Creating...' : 'Create Listing'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
