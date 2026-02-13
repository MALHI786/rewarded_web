'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authAPI, setAccessToken, getAccessToken } from '@/lib/api';

interface User {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    emailVerified: boolean;
    role: string;
}

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (email: string, password: string, firstName?: string, lastName?: string) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [refreshToken, setRefreshToken] = useState<string | null>(null);

    useEffect(() => {
        // Check for existing session
        const token = getAccessToken();
        const storedRefreshToken = localStorage.getItem('refreshToken');
        const storedUser = localStorage.getItem('user');

        if (token && storedUser) {
            setUser(JSON.parse(storedUser));
            setRefreshToken(storedRefreshToken);
        }
        setIsLoading(false);
    }, []);

    const login = async (email: string, password: string) => {
        const response = await authAPI.login({ email, password });
        setAccessToken(response.accessToken);
        localStorage.setItem('refreshToken', response.refreshToken);
        localStorage.setItem('user', JSON.stringify(response.user));
        setUser(response.user);
        setRefreshToken(response.refreshToken);
    };

    const register = async (
        email: string,
        password: string,
        firstName?: string,
        lastName?: string
    ) => {
        await authAPI.register({ email, password, firstName, lastName });
        // After registration, user needs to verify email
    };

    const logout = () => {
        if (refreshToken) {
            authAPI.logout(refreshToken).catch(() => { });
        }
        setAccessToken(null);
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        setUser(null);
        setRefreshToken(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                isLoading,
                isAuthenticated: !!user,
                login,
                register,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
}
