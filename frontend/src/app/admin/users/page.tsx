'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { adminAPI } from '@/lib/api';
import { BETA_MODE } from '@/lib/config';

interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  status: string;
  role: string;
  emailVerified: boolean;
  createdAt: string;
  wallet?: {
    creditsBalance: number;
  };
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export default function AdminUsersPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');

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
      loadUsers();
    }
  }, [isAuthenticated, authLoading, user, router]);

  const loadUsers = async (page = 1, searchQuery = search) => {
    setIsLoading(true);
    try {
      const response = await adminAPI.getUsers(page, 20, searchQuery || undefined);
      setUsers(response.users || []);
      setPagination(response.pagination || null);
    } catch (error) {
      console.error('Failed to load users:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadUsers(1, search);
  };

  const handleStatusChange = async (userId: string, newStatus: string) => {
    try {
      await adminAPI.updateUserStatus(userId, newStatus);
      loadUsers(pagination?.page || 1);
    } catch (error) {
      console.error('Failed to update user status:', error);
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
            <Link href="/admin/users" className="text-white font-medium border-b-2 border-purple-500 pb-2">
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
        {/* Beta Note */}
        {BETA_MODE && (
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-6">
            <div className="flex items-start gap-3">
              <span className="text-xl">ℹ️</span>
              <div>
                <h3 className="text-yellow-400 font-semibold">Beta Mode Note</h3>
                <p className="text-yellow-400/70 text-sm">
                  Demo credits stored in browser localStorage are not visible in this admin panel. 
                  Only backend database credits are shown here.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-white">👥 User Management</h1>
          
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by email..."
              className="px-4 py-2 bg-slate-800 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-purple-400"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition"
            >
              Search
            </button>
          </form>
        </div>

        {isLoading ? (
          <div className="text-center text-white/60 py-12">Loading users...</div>
        ) : users.length === 0 ? (
          <div className="text-center text-white/60 py-12">No users found</div>
        ) : (
          <>
            <div className="bg-slate-800 rounded-xl border border-white/10 overflow-hidden">
              <table className="w-full">
                <thead className="bg-slate-700">
                  <tr>
                    <th className="text-left text-white/60 text-sm font-medium px-4 py-3">User</th>
                    <th className="text-left text-white/60 text-sm font-medium px-4 py-3">Status</th>
                    <th className="text-left text-white/60 text-sm font-medium px-4 py-3">Role</th>
                    <th className="text-left text-white/60 text-sm font-medium px-4 py-3">Credits</th>
                    <th className="text-left text-white/60 text-sm font-medium px-4 py-3">Verified</th>
                    <th className="text-left text-white/60 text-sm font-medium px-4 py-3">Joined</th>
                    <th className="text-left text-white/60 text-sm font-medium px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-700/50">
                      <td className="px-4 py-3">
                        <p className="text-white font-medium">{u.firstName} {u.lastName}</p>
                        <p className="text-white/40 text-sm">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          u.status === 'ACTIVE' ? 'bg-green-500/20 text-green-400' :
                          u.status === 'SUSPENDED' ? 'bg-yellow-500/20 text-yellow-400' :
                          'bg-red-500/20 text-red-400'
                        }`}>
                          {u.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-white/60">{u.role}</td>
                      <td className="px-4 py-3 text-yellow-400">
                        {u.wallet?.creditsBalance ? Number(u.wallet.creditsBalance).toFixed(0) : '0'}
                      </td>
                      <td className="px-4 py-3">
                        {u.emailVerified ? (
                          <span className="text-green-400">✓</span>
                        ) : (
                          <span className="text-white/40">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-white/40 text-sm">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={u.status}
                          onChange={(e) => handleStatusChange(u.id, e.target.value)}
                          className="bg-slate-700 text-white text-sm px-2 py-1 rounded border border-white/20"
                        >
                          <option value="ACTIVE">Active</option>
                          <option value="SUSPENDED">Suspend</option>
                          <option value="BANNED">Ban</option>
                        </select>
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
                    onClick={() => loadUsers(page)}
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
      </main>
    </div>
  );
}
