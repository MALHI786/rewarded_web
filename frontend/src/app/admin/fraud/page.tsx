'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { adminAPI } from '@/lib/api';

interface FraudEvent {
  id: string;
  eventType: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  ipAddress?: string;
  deviceFingerprint?: string;
  metadata?: any;
  resolved: boolean;
  createdAt: string;
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    status: string;
  };
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export default function AdminFraudPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [events, setEvents] = useState<FraudEvent[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [severityFilter, setSeverityFilter] = useState('');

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
      loadFraudEvents();
    }
  }, [isAuthenticated, authLoading, user, router]);

  const loadFraudEvents = async (page = 1, severity = severityFilter) => {
    setIsLoading(true);
    try {
      const response = await adminAPI.getFraudEvents(page, 20, severity || undefined);
      setEvents(response.events || []);
      setPagination(response.pagination || null);
    } catch (error) {
      console.error('Failed to load fraud events:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFilterChange = (severity: string) => {
    setSeverityFilter(severity);
    loadFraudEvents(1, severity);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'HIGH': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      case 'MEDIUM': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'LOW': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      default: return 'bg-white/10 text-white/60';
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
            <Link href="/admin/withdrawals" className="text-white/60 hover:text-white transition">
              Withdrawals
            </Link>
            <Link href="/admin/fraud" className="text-white font-medium border-b-2 border-purple-500 pb-2">
              Fraud Events
            </Link>
          </nav>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-white">🚨 Fraud Detection</h1>
          
          <div className="flex gap-2">
            {['', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((sev) => (
              <button
                key={sev || 'all'}
                onClick={() => handleFilterChange(sev)}
                className={`px-4 py-2 rounded-lg text-sm transition ${
                  severityFilter === sev
                    ? 'bg-purple-500 text-white'
                    : 'bg-slate-800 text-white/60 hover:text-white'
                }`}
              >
                {sev || 'All'}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="text-center text-white/60 py-12">Loading fraud events...</div>
        ) : events.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-5xl mb-4">✅</div>
            <p className="text-white/60">No fraud events detected</p>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {events.map((event) => (
                <div
                  key={event.id}
                  className={`bg-slate-800 rounded-xl p-6 border ${getSeverityColor(event.severity)}`}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <span className={`px-2 py-1 rounded text-xs font-bold ${getSeverityColor(event.severity)}`}>
                          {event.severity}
                        </span>
                        <span className="text-white font-semibold">{event.eventType}</span>
                        {event.resolved && (
                          <span className="bg-green-500/20 text-green-400 px-2 py-1 rounded text-xs">
                            Resolved
                          </span>
                        )}
                      </div>
                      <p className="text-white/60">{event.description}</p>
                    </div>
                    <span className="text-white/40 text-sm">
                      {new Date(event.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <div className="grid md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-white/40 mb-1">User</p>
                      <p className="text-white">{event.user.email}</p>
                      <p className="text-white/40">
                        {event.user.firstName} {event.user.lastName}
                      </p>
                    </div>
                    <div>
                      <p className="text-white/40 mb-1">Account Status</p>
                      <span className={`px-2 py-1 rounded text-xs ${
                        event.user.status === 'ACTIVE' ? 'bg-green-500/20 text-green-400' :
                        event.user.status === 'SUSPENDED' ? 'bg-yellow-500/20 text-yellow-400' :
                        'bg-red-500/20 text-red-400'
                      }`}>
                        {event.user.status}
                      </span>
                    </div>
                    {event.ipAddress && (
                      <div>
                        <p className="text-white/40 mb-1">IP Address</p>
                        <p className="text-white font-mono">{event.ipAddress}</p>
                      </div>
                    )}
                    {event.deviceFingerprint && (
                      <div>
                        <p className="text-white/40 mb-1">Device ID</p>
                        <p className="text-white font-mono text-xs">
                          {event.deviceFingerprint.substring(0, 16)}...
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-4 border-t border-white/10 flex gap-2">
                    <Link
                      href={`/admin/users?search=${event.user.email}`}
                      className="px-3 py-1 bg-white/10 text-white rounded text-sm hover:bg-white/20 transition"
                    >
                      View User
                    </Link>
                    {event.user.status === 'ACTIVE' && (
                      <button
                        onClick={() => adminAPI.updateUserStatus(event.user.id, 'SUSPENDED')}
                        className="px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded text-sm hover:bg-yellow-500/30 transition"
                      >
                        Suspend User
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {pagination && pagination.pages > 1 && (
              <div className="flex justify-center gap-2 mt-6">
                {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => loadFraudEvents(page)}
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

        {/* Fraud Types Legend */}
        <div className="mt-8 bg-slate-800 rounded-xl p-6 border border-white/10">
          <h3 className="text-white font-bold mb-4">📊 Fraud Event Types</h3>
          <div className="grid md:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-white font-medium">IP_LIMIT_EXCEEDED</p>
              <p className="text-white/40">Too many accounts from same IP</p>
            </div>
            <div>
              <p className="text-white font-medium">DEVICE_LIMIT_EXCEEDED</p>
              <p className="text-white/40">Too many accounts from same device</p>
            </div>
            <div>
              <p className="text-white font-medium">RAPID_COMPLETIONS</p>
              <p className="text-white/40">Unusually fast offer completions</p>
            </div>
            <div>
              <p className="text-white font-medium">DUPLICATE_COMPLETION</p>
              <p className="text-white/40">Attempted to complete same offer twice</p>
            </div>
            <div>
              <p className="text-white font-medium">SUSPICIOUS_WITHDRAWAL</p>
              <p className="text-white/40">Large or unusual withdrawal pattern</p>
            </div>
            <div>
              <p className="text-white font-medium">VPN_DETECTED</p>
              <p className="text-white/40">VPN or proxy usage detected</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
