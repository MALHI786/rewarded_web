'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { listingsAPI } from '@/lib/api';
import { BETA_MODE } from '@/lib/config';

interface Listing {
  id: string;
  title: string;
  description?: string;
  price: number;
  category: string;
  city?: string;
  phone?: string;
  images: string[];
  status: string;
  viewCount: number;
  isFeatured: boolean;
  isUrgent: boolean;
  createdAt: string;
  expiresAt?: string;
}

export default function MyListingsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
      return;
    }

    if (isAuthenticated) {
      loadListings();
    }
  }, [isAuthenticated, authLoading, router, page]);

  const loadListings = async () => {
    setIsLoading(true);
    try {
      const response = await listingsAPI.getMy(page, 20);
      
      // BETA: Merge with demo listings from localStorage
      let allListings = response?.listings || [];
      
      if (BETA_MODE) {
        const demoListings = JSON.parse(localStorage.getItem('demo_listings') || '[]');
        allListings = [...demoListings, ...allListings];
      }
      
      setListings(allListings);
      if (response?.pagination) {
        setTotalPages(response.pagination.pages);
      }
    } catch (error) {
      console.error('Failed to load listings:', error);
      
      // BETA: Load from localStorage if API fails
      if (BETA_MODE) {
        const demoListings = JSON.parse(localStorage.getItem('demo_listings') || '[]');
        setListings(demoListings);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this listing?')) return;

    try {
      // BETA: Delete from localStorage first
      if (id.startsWith('demo-')) {
        const demoListings = JSON.parse(localStorage.getItem('demo_listings') || '[]');
        const updated = demoListings.filter((l: any) => l.id !== id);
        localStorage.setItem('demo_listings', JSON.stringify(updated));
        setListings(listings.filter(l => l.id !== id));
        return;
      }

      await listingsAPI.delete(id);
      setListings(listings.filter(l => l.id !== id));
    } catch (error) {
      console.error('Failed to delete listing:', error);
      alert('Failed to delete listing');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return 'bg-green-500/20 text-green-400';
      case 'EXPIRED':
        return 'bg-red-500/20 text-red-400';
      case 'SOLD':
        return 'bg-blue-500/20 text-blue-400';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  if (authLoading) {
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
            <Link href="/create-listing" className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-lg hover:opacity-90 transition">
              Create Listing
            </Link>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">📦 My Listings</h1>
            <p className="text-white/60">Manage your marketplace listings</p>
          </div>
          <Link
            href="/create-listing"
            className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-3 rounded-lg font-semibold hover:opacity-90 transition"
          >
            + New Listing
          </Link>
        </div>

        {isLoading ? (
          <div className="text-center text-white/60 py-12">Loading your listings...</div>
        ) : listings.length === 0 ? (
          <div className="bg-white/5 backdrop-blur rounded-xl p-12 border border-white/10 text-center">
            <p className="text-white text-xl mb-2">📭 No listings yet</p>
            <p className="text-white/60 mb-6">Create your first listing to get started!</p>
            <Link
              href="/create-listing"
              className="inline-block bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-3 rounded-lg font-semibold hover:opacity-90 transition"
            >
              Create Your First Listing
            </Link>
          </div>
        ) : (
          <>
            <div className="grid gap-6">
              {listings.map((listing) => (
                <div
                  key={listing.id}
                  className="bg-white/5 backdrop-blur rounded-xl border border-white/10 overflow-hidden hover:border-purple-500/50 transition"
                >
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-xl font-bold text-white">{listing.title}</h3>
                          {listing.isFeatured && (
                            <span className="bg-yellow-500/20 text-yellow-400 text-xs px-2 py-1 rounded">
                              ⭐ Featured
                            </span>
                          )}
                          {listing.isUrgent && (
                            <span className="bg-red-500/20 text-red-400 text-xs px-2 py-1 rounded">
                              🔥 Urgent
                            </span>
                          )}
                        </div>
                        <p className="text-white/60 text-sm mb-3">{listing.description || 'No description'}</p>
                        <div className="flex items-center gap-4 text-sm text-white/40">
                          <span>💰 Rs. {listing.price.toLocaleString()}</span>
                          <span>📂 {listing.category}</span>
                          {listing.city && <span>📍 {listing.city}</span>}
                          <span>👁️ {listing.viewCount || 0} views</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className={`px-3 py-1 rounded text-xs font-medium ${getStatusColor(listing.status)}`}>
                          {listing.status}
                        </span>
                        <span className="text-white/40 text-xs">
                          {new Date(listing.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Link
                        href={`/marketplace?id=${listing.id}`}
                        className="flex-1 bg-white/10 text-white py-2 px-4 rounded-lg text-center hover:bg-white/20 transition"
                      >
                        View
                      </Link>
                      <button
                        onClick={() => handleDelete(listing.id)}
                        className="bg-red-500/20 text-red-400 py-2 px-6 rounded-lg hover:bg-red-500/30 transition"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-8">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="px-4 py-2 text-white">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
