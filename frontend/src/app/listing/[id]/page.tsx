'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { listingsAPI } from '@/lib/api';
import { BETA_MODE } from '@/lib/config';

interface Listing {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  city: string;
  phone?: string;
  images?: string[];
  isFeatured: boolean;
  isUrgent: boolean;
  status: string;
  views: number;
  createdAt: string;
  user?: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
  };
}

export default function ListingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const [listing, setListing] = useState<Listing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    loadListing();
  }, [params.id]);

  const loadListing = async () => {
    setIsLoading(true);
    setError('');
    try {
      const id = params.id as string;

      // Check if it's a demo listing
      if (id.startsWith('demo-')) {
        const demoListings = JSON.parse(localStorage.getItem('demo_listings') || '[]');
        const demoListing = demoListings.find((l: any) => l.id === id);
        
        if (demoListing) {
          setListing({
            ...demoListing,
            views: Math.floor(Math.random() * 100),
            user: {
              id: 'demo-user',
              email: 'demo@example.com',
              firstName: 'Demo',
              lastName: 'User'
            }
          });
        } else {
          setError('Listing not found');
        }
      } else {
        // Load from API
        const data = await listingsAPI.get(id);
        setListing(data);
      }
    } catch (err: any) {
      console.error('Failed to load listing:', err);
      setError('Failed to load listing details');
    } finally {
      setIsLoading(false);
    }
  };

  const handleContactSeller = () => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    if (listing?.phone) {
      window.location.href = `tel:${listing.phone}`;
    } else {
      alert('Contact information not available');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-lg">Loading listing...</div>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 text-lg mb-4">{error || 'Listing not found'}</p>
          <Link href="/marketplace" className="text-purple-400 hover:text-purple-300">
            ← Back to Marketplace
          </Link>
        </div>
      </div>
    );
  }

  const images = listing.images && listing.images.length > 0 
    ? listing.images 
    : ['https://via.placeholder.com/800x600?text=No+Image'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <header className="border-b border-white/10 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/" className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            RewardsMarket
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/marketplace" className="text-white/80 hover:text-white transition">
              Marketplace
            </Link>
            <Link href="/dashboard" className="text-white/80 hover:text-white transition">
              Dashboard
            </Link>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Back Button */}
        <Link href="/marketplace" className="inline-flex items-center text-white/60 hover:text-white mb-6 transition">
          <span className="mr-2">←</span> Back to Marketplace
        </Link>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Images Section */}
          <div>
            {/* Main Image */}
            <div className="relative bg-black/30 rounded-xl overflow-hidden mb-4 aspect-square">
              <img
                src={images[currentImageIndex]}
                alt={listing.title}
                className="w-full h-full object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = 'https://via.placeholder.com/800x600?text=Image+Not+Available';
                }}
              />
              {(listing.isFeatured || listing.isUrgent) && (
                <div className="absolute top-4 left-4 flex gap-2">
                  {listing.isFeatured && (
                    <span className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-sm font-bold px-3 py-1 rounded-full">
                      Featured
                    </span>
                  )}
                  {listing.isUrgent && (
                    <span className="bg-red-500 text-white text-sm font-bold px-3 py-1 rounded-full">
                      Urgent
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Thumbnail Gallery */}
            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentImageIndex(idx)}
                    className={`aspect-square rounded-lg overflow-hidden border-2 transition ${
                      idx === currentImageIndex 
                        ? 'border-purple-500' 
                        : 'border-white/20 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${listing.title} ${idx + 1}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://via.placeholder.com/200?text=N/A';
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details Section */}
          <div className="space-y-6">
            {/* Title & Price */}
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">{listing.title}</h1>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold text-green-400">
                  Rs. {listing.price.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Status Badge */}
            <div className="flex items-center gap-2">
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                listing.status === 'ACTIVE' ? 'bg-green-500/20 text-green-400' :
                listing.status === 'SOLD' ? 'bg-blue-500/20 text-blue-400' :
                'bg-gray-500/20 text-gray-400'
              }`}>
                {listing.status}
              </span>
              <span className="text-white/40 text-sm">• {listing.views || 0} views</span>
            </div>

            {/* Category & Location */}
            <div className="flex gap-4">
              <div className="bg-white/5 rounded-lg px-4 py-2 border border-white/10">
                <span className="text-white/60 text-sm">Category</span>
                <p className="text-white font-medium capitalize">{listing.category}</p>
              </div>
              {listing.city && (
                <div className="bg-white/5 rounded-lg px-4 py-2 border border-white/10">
                  <span className="text-white/60 text-sm">Location</span>
                  <p className="text-white font-medium">{listing.city}</p>
                </div>
              )}
            </div>

            {/* Description */}
            <div className="bg-white/5 rounded-xl p-6 border border-white/10">
              <h2 className="text-lg font-bold text-white mb-3">Description</h2>
              <p className="text-white/80 whitespace-pre-line">
                {listing.description || 'No description provided.'}
              </p>
            </div>

            {/* Seller Info */}
            <div className="bg-white/5 rounded-xl p-6 border border-white/10">
              <h2 className="text-lg font-bold text-white mb-3">Seller Information</h2>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-bold text-xl">
                  {listing.user?.firstName?.[0] || 'U'}
                </div>
                <div>
                  <p className="text-white font-medium">
                    {listing.user?.firstName && listing.user?.lastName 
                      ? `${listing.user.firstName} ${listing.user.lastName}`
                      : 'Seller'}
                  </p>
                  <p className="text-white/40 text-sm">
                    Listed on {new Date(listing.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {listing.phone && (
                <div className="mb-4">
                  <p className="text-white/60 text-sm mb-1">Phone Number</p>
                  <p className="text-white font-medium">{listing.phone}</p>
                </div>
              )}

              <button
                onClick={handleContactSeller}
                className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold py-3 rounded-lg hover:from-purple-600 hover:to-pink-600 transition"
              >
                📞 Contact Seller
              </button>
            </div>

            {/* Posted Date */}
            <div className="text-white/40 text-sm">
              Posted {new Date(listing.createdAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
