/**
 * Analytics Tracking Utility
 * 
 * WHY: Client-side tracking for:
 * - Page views with engagement metrics
 * - Session management
 * - Fingerprint generation (for quality scoring)
 * 
 * This data helps prove traffic quality to ad networks.
 */

import { api } from './api';

// Session ID persists across page loads
const SESSION_STORAGE_KEY = 'analytics_session_id';
const FINGERPRINT_KEY = 'device_fingerprint';

interface PageViewData {
    pagePath: string;
    pageType: 'home' | 'earn' | 'marketplace' | 'listing' | 'offer' | 'dashboard' | 'wallet';
    referrer?: string;
}

interface PageViewResult {
    pageViewId: string;
    sessionId: string;
}

/**
 * Get or create session ID
 */
export function getSessionId(): string {
    if (typeof window === 'undefined') return '';
    
    let sessionId = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!sessionId) {
        sessionId = crypto.randomUUID();
        sessionStorage.setItem(SESSION_STORAGE_KEY, sessionId);
    }
    return sessionId;
}

/**
 * Generate a simple device fingerprint
 * Note: This is a basic fingerprint for quality scoring, not tracking.
 */
export function getDeviceFingerprint(): string {
    if (typeof window === 'undefined') return '';
    
    // Check localStorage for existing fingerprint
    let fingerprint = localStorage.getItem(FINGERPRINT_KEY);
    if (fingerprint) return fingerprint;
    
    // Generate new fingerprint from browser attributes
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    let canvasData = '';
    
    if (ctx) {
        ctx.textBaseline = 'top';
        ctx.font = '14px Arial';
        ctx.fillText('fingerprint', 2, 2);
        canvasData = canvas.toDataURL();
    }
    
    const data = [
        navigator.userAgent,
        navigator.language,
        screen.width,
        screen.height,
        screen.colorDepth,
        new Date().getTimezoneOffset(),
        canvasData.slice(0, 100),
    ].join('|');
    
    // Simple hash
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
        const char = data.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    
    fingerprint = Math.abs(hash).toString(16);
    localStorage.setItem(FINGERPRINT_KEY, fingerprint);
    
    return fingerprint;
}

/**
 * Track a page view
 */
export async function trackPageView(data: PageViewData): Promise<PageViewResult | null> {
    try {
        const response = await api.post('/analytics/pageview', {
            ...data,
            sessionId: getSessionId(),
            referrer: data.referrer || document.referrer,
            deviceFingerprint: getDeviceFingerprint(),
        });
        
        return response.data;
    } catch (error) {
        console.warn('Failed to track page view:', error);
        return null;
    }
}

/**
 * Update page view with engagement data
 * Call this when user leaves the page
 */
export async function updatePageView(
    pageViewId: string,
    data: {
        timeOnPage?: number;
        scrollDepth?: number;
        clickCount?: number;
    }
): Promise<void> {
    try {
        await api.post(`/analytics/pageview/${pageViewId}/update`, data);
    } catch (error) {
        console.warn('Failed to update page view:', error);
    }
}

/**
 * Hook for tracking page engagement
 * Usage: const { startTracking, stopTracking } = usePageTracking('earn');
 */
export function createPageTracker(pageType: PageViewData['pageType']) {
    let pageViewId: string | null = null;
    let startTime: number | null = null;
    let maxScrollDepth = 0;
    let clickCount = 0;
    
    const handleScroll = () => {
        const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
        const currentScroll = window.scrollY;
        const scrollPercent = scrollHeight > 0 ? Math.round((currentScroll / scrollHeight) * 100) : 100;
        maxScrollDepth = Math.max(maxScrollDepth, scrollPercent);
    };
    
    const handleClick = () => {
        clickCount++;
    };
    
    const startTracking = async (pagePath: string) => {
        if (typeof window === 'undefined') return;
        
        startTime = Date.now();
        maxScrollDepth = 0;
        clickCount = 0;
        
        window.addEventListener('scroll', handleScroll);
        window.addEventListener('click', handleClick);
        
        const result = await trackPageView({
            pagePath,
            pageType,
        });
        
        if (result) {
            pageViewId = result.pageViewId;
        }
    };
    
    const stopTracking = async () => {
        if (typeof window === 'undefined') return;
        
        window.removeEventListener('scroll', handleScroll);
        window.removeEventListener('click', handleClick);
        
        if (pageViewId && startTime) {
            const timeOnPage = Math.round((Date.now() - startTime) / 1000);
            await updatePageView(pageViewId, {
                timeOnPage,
                scrollDepth: maxScrollDepth,
                clickCount,
            });
        }
        
        pageViewId = null;
        startTime = null;
    };
    
    return { startTracking, stopTracking };
}

/**
 * React hook for automatic page tracking
 * Usage: usePageTracking('/earn', 'earn');
 */
export function usePageTrackingEffect(pagePath: string, pageType: PageViewData['pageType']) {
    // This is a factory that creates the effect logic
    // The actual hook should be used in the component
    const tracker = createPageTracker(pageType);
    
    return {
        onMount: () => tracker.startTracking(pagePath),
        onUnmount: () => tracker.stopTracking(),
    };
}
