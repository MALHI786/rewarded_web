// API Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

// Token management
let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
    accessToken = token;
    if (token) {
        localStorage.setItem('accessToken', token);
    } else {
        localStorage.removeItem('accessToken');
    }
}

export function getAccessToken(): string | null {
    if (!accessToken && typeof window !== 'undefined') {
        accessToken = localStorage.getItem('accessToken');
    }
    return accessToken;
}

// Base fetch wrapper
async function fetchAPI<T>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {
    const token = getAccessToken();

    const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
    };

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Request failed' }));
        throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json();
}

// ==================== Auth API ====================

export const authAPI = {
    register: (data: { email: string; password: string; firstName?: string; lastName?: string }) =>
        fetchAPI('/auth/register', { method: 'POST', body: JSON.stringify(data) }),

    login: (data: { email: string; password: string }) =>
        fetchAPI<{ user: any; accessToken: string; refreshToken: string }>('/auth/login', {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    verifyEmail: (token: string) =>
        fetchAPI('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) }),

    resendVerification: (userId: string) =>
        fetchAPI('/auth/resend-verification', { method: 'POST', body: JSON.stringify({ userId }) }),

    forgotPassword: (email: string) =>
        fetchAPI('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),

    resetPassword: (token: string, password: string) =>
        fetchAPI('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) }),

    refresh: (refreshToken: string) =>
        fetchAPI<{ accessToken: string; refreshToken: string }>('/auth/refresh', {
            method: 'POST',
            body: JSON.stringify({ refreshToken }),
        }),

    logout: (refreshToken: string) =>
        fetchAPI('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) }),
};

// ==================== Offers API ====================

export const offersAPI = {
    getAll: (params?: { category?: string; page?: number; limit?: number }) => {
        const query = new URLSearchParams(params as any).toString();
        return fetchAPI<any>(`/offers${query ? `?${query}` : ''}`);
    },

    get: (id: string) => fetchAPI<any>(`/offers/${id}`),

    start: (id: string, deviceFingerprint?: string) =>
        fetchAPI<{ trackingUrl: string; offer: any }>(`/offers/${id}/start`, {
            method: 'POST',
            body: JSON.stringify({ offerId: id, deviceFingerprint }),
        }),
};

// ==================== Rewards API ====================

export const rewardsAPI = {
    getHistory: (page = 1, limit = 20) =>
        fetchAPI<any>(`/rewards/history?page=${page}&limit=${limit}`),

    getStats: () => fetchAPI<any>('/rewards/stats'),
};

// ==================== Wallet API ====================

export const walletAPI = {
    get: () => fetchAPI<any>('/wallet'),

    getTransactions: (page = 1, limit = 20) =>
        fetchAPI<any>(`/wallet/transactions?page=${page}&limit=${limit}`),

    withdraw: (data: { amount: number; paymentMethod: string; paymentDetails: any }) =>
        fetchAPI('/wallet/withdraw', { method: 'POST', body: JSON.stringify(data) }),

    getWithdrawals: (page = 1, limit = 10) =>
        fetchAPI<any>(`/wallet/withdrawals?page=${page}&limit=${limit}`),
};

// ==================== Marketplace API ====================

export const listingsAPI = {
    getAll: (params?: {
        category?: string;
        city?: string;
        minPrice?: number;
        maxPrice?: number;
        search?: string;
        page?: number;
        limit?: number;
    }) => {
        const query = new URLSearchParams(params as any).toString();
        return fetchAPI<any>(`/listings${query ? `?${query}` : ''}`);
    },

    get: (id: string) => fetchAPI<any>(`/listings/${id}`),

    create: (data: any) =>
        fetchAPI('/listings', { method: 'POST', body: JSON.stringify(data) }),

    update: (id: string, data: any) =>
        fetchAPI(`/listings/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

    delete: (id: string) =>
        fetchAPI(`/listings/${id}`, { method: 'DELETE' }),

    getMy: (page = 1, limit = 20) =>
        fetchAPI<any>(`/listings/my/all?page=${page}&limit=${limit}`),

    feature: (id: string) =>
        fetchAPI(`/listings/${id}/feature`, { method: 'POST' }),

    boost: (id: string, type: 'boost' | 'urgent') =>
        fetchAPI(`/listings/${id}/boost`, { method: 'POST', body: JSON.stringify({ type }) }),

    getPricing: () => fetchAPI<any>('/listings/pricing'),
};

// ==================== Admin API ====================

export const adminAPI = {
    getDashboard: () => fetchAPI<any>('/admin/dashboard'),

    getUsers: (page = 1, limit = 20, search?: string) => {
        const params = new URLSearchParams({ page: String(page), limit: String(limit) });
        if (search) params.append('search', search);
        return fetchAPI<any>(`/admin/users?${params}`);
    },

    getUser: (id: string) => fetchAPI<any>(`/admin/users/${id}`),

    updateUserStatus: (id: string, status: string) =>
        fetchAPI(`/admin/users/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),

    getWithdrawals: (page = 1, limit = 20) =>
        fetchAPI<any>(`/admin/withdrawals?page=${page}&limit=${limit}`),

    approveWithdrawal: (id: string, notes?: string) =>
        fetchAPI(`/admin/withdrawals/${id}/approve`, { method: 'PUT', body: JSON.stringify({ notes }) }),

    rejectWithdrawal: (id: string, reason: string) =>
        fetchAPI(`/admin/withdrawals/${id}/reject`, { method: 'PUT', body: JSON.stringify({ reason }) }),

    getFraudEvents: (page = 1, limit = 20, severity?: string) => {
        const params = new URLSearchParams({ page: String(page), limit: String(limit) });
        if (severity) params.append('severity', severity);
        return fetchAPI<any>(`/admin/fraud?${params}`);
    },

    getOffers: (page = 1, limit = 20) =>
        fetchAPI<any>(`/admin/offers?page=${page}&limit=${limit}`),

    createOffer: (data: any) =>
        fetchAPI('/admin/offers', { method: 'POST', body: JSON.stringify(data) }),

    updateOffer: (id: string, data: any) =>
        fetchAPI(`/admin/offers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
};
