'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { useWallet } from '@/lib/wallet-context';
import { listingsAPI } from '@/lib/api';
import { BETA_MODE } from '@/lib/config';

interface Listing {
  id: string;
  title: string;
  description?: string;
  price: number;
  images: string[];
  category: string;
  city?: string;
  isFeatured: boolean;
  isUrgent: boolean;
  views: number;
  createdAt: string;
  user?: {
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

export default function MarketplacePage() {
  const { isAuthenticated } = useAuth();
  const { wallet } = useWallet();
  const [listings, setListings] = useState<Listing[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState({
    category: '',
    city: '',
    minPrice: '',
    maxPrice: '',
    search: '',
  });

  useEffect(() => {
    loadListings();
  }, []);

  const loadListings = async (page = 1) => {
    setIsLoading(true);
    try {
      const params: any = { page, limit: 12 };
      if (filters.category) params.category = filters.category;
      if (filters.city) params.city = filters.city;
      if (filters.minPrice) params.minPrice = parseFloat(filters.minPrice);
      if (filters.maxPrice) params.maxPrice = parseFloat(filters.maxPrice);
      if (filters.search) params.search = filters.search;

      const response = await listingsAPI.getAll(params);
      
      // BETA: Merge with demo listings from localStorage
      let allListings = response?.listings || [];
      if (BETA_MODE) {
        const demoListings = JSON.parse(localStorage.getItem('demo_listings') || '[]');
        allListings = [...demoListings, ...allListings];
      }
      
      setListings(allListings);
      setPagination(response?.pagination || null);
    } catch (error) {
      console.error('Failed to load listings:', error);
      
      // BETA: Load demo listings if API fails
      if (BETA_MODE) {
        const demoListings = JSON.parse(localStorage.getItem('demo_listings') || '[]');
        setListings(demoListings);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadListings(1);
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters({ ...filters, [key]: value });
  };

  const categories = [
    { value: '', label: 'All Categories' },
    { value: 'electronics', label: 'Electronics' },
    { value: 'vehicles', label: 'Vehicles' },
    { value: 'property', label: 'Property' },
    { value: 'furniture', label: 'Furniture' },
    { value: 'fashion', label: 'Fashion' },
    { value: 'services', label: 'Services' },
    { value: 'other', label: 'Other' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <header className="border-b border-white/10 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/" className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            RewardsMarket
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/earn" className="text-white/80 hover:text-white transition">
              Earn
            </Link>
            {isAuthenticated ? (
              <>
                <Link href="/dashboard" className="text-white/80 hover:text-white transition">
                  Dashboard
                </Link>
                <div className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
                  <span className="text-yellow-400">💰</span>
                  <span className="text-white font-semibold">
                    {wallet?.creditsBalance.toFixed(0) || 0}
                  </span>
                </div>
                <Link
                  href="/create-listing"
                  className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-lg hover:opacity-90 transition"
                >
                  + Sell Item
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
                  Register
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">🛒 Marketplace</h1>
          <p className="text-white/60">
            Buy and sell items. Use your credits to boost listings for more visibility.
          </p>
        </div>

        {/* Search & Filters */}
        <form onSubmit={handleSearch} className="bg-white/5 backdrop-blur rounded-xl p-4 mb-8 border border-white/10">
          <div className="grid md:grid-cols-6 gap-4">
            <div className="md:col-span-2">
              <input
                type="text"
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                placeholder="Search listings..."
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-purple-400"
              />
            </div>
            <div>
              <select
                value={filters.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-purple-400"
              >
                {categories.map((cat) => (
                  <option key={cat.value} value={cat.value} className="bg-slate-800">
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <input
                type="text"
                value={filters.city}
                onChange={(e) => handleFilterChange('city', e.target.value)}
                placeholder="City"
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-purple-400"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                value={filters.minPrice}
                onChange={(e) => handleFilterChange('minPrice', e.target.value)}
                placeholder="Min Rs."
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-purple-400"
              />
              <input
                type="number"
                value={filters.maxPrice}
                onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                placeholder="Max Rs."
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-purple-400"
              />
            </div>
            <div>
              <button
                type="submit"
                className="w-full bg-purple-500 text-white py-2 px-4 rounded-lg hover:bg-purple-600 transition"
              >
                Search
              </button>
            </div>
          </div>
        </form>

        {/* Results */}
        {isLoading ? (
          <div className="text-center py-16">
            <div className="text-white/60">Loading listings...</div>
          </div>
        ) : listings.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">📦</div>
            <h3 className="text-xl font-bold text-white mb-2">No listings found</h3>
            <p className="text-white/60 mb-6">Be the first to list something!</p>
            <Link
              href="/create-listing"
              className="inline-block bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-3 rounded-lg hover:opacity-90 transition"
            >
              Create Listing
            </Link>
          </div>
        ) : (
          <>
            <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-4">
              {listings.map((listing) => (
                <Link
                  key={listing.id}
                  href={`/listing/${listing.id}`}
                  className="bg-white/5 backdrop-blur rounded-xl overflow-hidden border border-white/10 hover:border-purple-500/50 transition group"
                >
                  {/* Image */}
                  <div className="aspect-square bg-white/10 relative">
                    {listing.images?.[0] ? (
                      <img
                        src={listing.images[0]}
                        alt={listing.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl text-white/20">
                        📷
                      </div>
                    )}
                    {listing.isFeatured && (
                      <span className="absolute top-2 left-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs px-2 py-1 rounded">
                        Featured
                      </span>
                    )}
                    {listing.isUrgent && (
                      <span className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded">
                        Urgent
                      </span>
                    )}
                  </div>

                  {/* Details */}
                  <div className="p-4">
                    <h3 className="text-white font-semibold mb-1 group-hover:text-purple-400 transition line-clamp-2">
                      {listing.title}
                    </h3>
                    <p className="text-purple-400 font-bold text-lg mb-2">
                      Rs. {listing.price.toLocaleString()}
                    </p>
                    <div className="flex justify-between text-white/40 text-xs">
                      <span>{listing.city || 'Unknown'}</span>
                      <span>{listing.views} views</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {pagination && pagination.pages > 1 && (
              <div className="flex justify-center gap-2 mt-8">
                {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => loadListings(page)}
                    className={`px-4 py-2 rounded-lg transition ${
                      pagination.page === page
                        ? 'bg-purple-500 text-white'
                        : 'bg-white/10 text-white/60 hover:text-white'
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {/* Boost Info */}
        <div className="mt-12 bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-xl p-6 border border-purple-500/30">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-white font-bold mb-2">🚀 Boost Your Listings</h3>
              <p className="text-white/60">
                Use your credits to feature or boost your listings for more visibility and faster sales.
              </p>
            </div>
            <Link
              href="/earn"
              className="inline-block bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-3 rounded-lg text-center hover:opacity-90 transition"
            >
              Earn More Credits
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
