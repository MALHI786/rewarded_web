'use client';

import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { walletAPI } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

// BETA MODE: Demo wallet for testing
const DEMO_WALLET_KEY = 'demo_wallet_credits';

interface Wallet {
    id: string;
    creditsBalance: number;
    pendingBalance: number;
    lifetimeEarned: number;
    lifetimeWithdrawn: number;
    lifetimeSpent: number;
}

interface WalletContextType {
    wallet: Wallet | null;
    isLoading: boolean;
    refresh: () => Promise<void>;
    addDemoCredits: (amount: number) => void;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

// BETA: Get persisted demo credits from localStorage
function getDemoCredits(): number {
    if (typeof window === 'undefined') return 0;
    const stored = localStorage.getItem(DEMO_WALLET_KEY);
    return stored ? parseFloat(stored) : 0;
}

// BETA: Persist demo credits to localStorage
function setDemoCredits(amount: number) {
    if (typeof window !== 'undefined') {
        localStorage.setItem(DEMO_WALLET_KEY, amount.toString());
    }
}

export function WalletProvider({ children }: { children: ReactNode }) {
    const { isAuthenticated } = useAuth();
    const [wallet, setWallet] = useState<Wallet | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const fetchWallet = async () => {
        if (!isAuthenticated) {
            setWallet(null);
            return;
        }
        setIsLoading(true);
        try {
            const data = await walletAPI.get();
            // Merge with demo credits for beta mode
            const demoCredits = getDemoCredits();
            setWallet({
                ...data,
                creditsBalance: parseFloat(data.creditsBalance) + demoCredits,
                pendingBalance: parseFloat(data.pendingBalance),
                lifetimeEarned: parseFloat(data.lifetimeEarned) + demoCredits,
                lifetimeWithdrawn: parseFloat(data.lifetimeWithdrawn),
                lifetimeSpent: parseFloat(data.lifetimeSpent),
            });
        } catch (error) {
            console.error('Failed to fetch wallet:', error);
            // BETA: Create demo wallet if API fails
            const demoCredits = getDemoCredits();
            setWallet({
                id: 'demo-wallet',
                creditsBalance: demoCredits,
                pendingBalance: 0,
                lifetimeEarned: demoCredits,
                lifetimeWithdrawn: 0,
                lifetimeSpent: 0,
            });
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchWallet();
    }, [isAuthenticated]);

    const addDemoCredits = (amount: number) => {
        // BETA: Add demo credits and persist to localStorage
        const currentDemo = getDemoCredits();
        const newDemoTotal = currentDemo + amount;
        setDemoCredits(newDemoTotal);

        if (wallet) {
            setWallet({
                ...wallet,
                creditsBalance: wallet.creditsBalance + amount,
                lifetimeEarned: wallet.lifetimeEarned + amount,
            });
        } else {
            // Create demo wallet if none exists
            setWallet({
                id: 'demo-wallet',
                creditsBalance: newDemoTotal,
                pendingBalance: 0,
                lifetimeEarned: newDemoTotal,
                lifetimeWithdrawn: 0,
                lifetimeSpent: 0,
            });
        }
    };

    return (
        <WalletContext.Provider value={{ wallet, isLoading, refresh: fetchWallet, addDemoCredits }}>
            {children}
        </WalletContext.Provider>
    );
}

export function useWallet() {
    const context = useContext(WalletContext);
    if (!context) {
        throw new Error('useWallet must be used within WalletProvider');
    }
    return context;
}

