/**
 * Seed Script for Ad Networks
 * 
 * Run with: npx ts-node prisma/seed-ad-networks.ts
 * 
 * This creates sample ad networks and ad units for testing.
 */

import { PrismaClient } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

const prisma = new PrismaClient();

async function main() {
    console.log('Seeding ad networks...');

    // Create sample ad networks
    const networks = await Promise.all([
        // CPA Network - AdGate
        prisma.adNetwork.upsert({
            where: { name: 'adgate' },
            update: {},
            create: {
                name: 'adgate',
                type: 'CPA_NETWORK',
                displayName: 'AdGate Media',
                apiEndpoint: 'https://api.adgatemedia.com',
                secretKey: process.env.ADGATE_SECRET || 'test-secret',
                publisherId: process.env.ADGATE_PUBLISHER_ID || 'test-publisher',
                postbackUrl: '/ads/postback/adgate',
                defaultUserSplit: new Decimal(0.70),
                defaultPlatformSplit: new Decimal(0.30),
                maxDailyClicks: 100,
                minViewDuration: 5,
                isActive: true,
                isTestMode: true,
            },
        }),

        // CPA Network - OfferToro
        prisma.adNetwork.upsert({
            where: { name: 'offertoro' },
            update: {},
            create: {
                name: 'offertoro',
                type: 'CPA_NETWORK',
                displayName: 'OfferToro',
                apiEndpoint: 'https://api.offertoro.com',
                secretKey: process.env.OFFERTORO_SECRET || 'test-secret',
                publisherId: process.env.OFFERTORO_PUBLISHER_ID || 'test-publisher',
                postbackUrl: '/ads/postback/offertoro',
                defaultUserSplit: new Decimal(0.70),
                defaultPlatformSplit: new Decimal(0.30),
                isActive: true,
                isTestMode: true,
            },
        }),

        // Direct Sponsor Example
        prisma.adNetwork.upsert({
            where: { name: 'demo-sponsor' },
            update: {},
            create: {
                name: 'demo-sponsor',
                type: 'DIRECT_SPONSOR',
                displayName: 'Demo Sponsor',
                secretKey: 'demo-webhook-secret',
                postbackUrl: '/ads/postback/demo-sponsor',
                defaultUserSplit: new Decimal(0.70),
                defaultPlatformSplit: new Decimal(0.30),
                isActive: true,
                isTestMode: true,
            },
        }),
    ]);

    console.log(`Created ${networks.length} ad networks`);

    // Get network IDs
    const adgateNetwork = networks[0];
    const offertoroNetwork = networks[1];
    const demoNetwork = networks[2];

    // Create sample ad units
    const adUnits = await Promise.all([
        // Survey Offer
        prisma.adUnit.upsert({
            where: { networkId_externalId: { networkId: adgateNetwork.id, externalId: 'survey-001' } },
            update: {},
            create: {
                networkId: adgateNetwork.id,
                externalId: 'survey-001',
                name: 'Quick Survey',
                type: 'SURVEY',
                title: 'Complete a Quick Survey',
                description: 'Share your opinion on consumer products (2-3 minutes)',
                instructions: '1. Click to start survey\\n2. Answer all questions honestly\\n3. Submit your responses',
                payoutAmount: new Decimal(50),
                userPayout: new Decimal(35),
                platformPayout: new Decimal(15),
                category: 'surveys',
                dailyLimit: 3,
                userLifetimeLimit: 20,
                targetUrl: 'https://example.com/survey?id=001',
                minViewDuration: 5,
                requiresClick: true,
                requiresCompletion: true,
                disclaimer: 'This is a sponsored survey. Complete honestly to earn credits. Fraudulent responses will result in account suspension.',
                isActive: true,
            },
        }),

        // App Install Offer
        prisma.adUnit.upsert({
            where: { networkId_externalId: { networkId: adgateNetwork.id, externalId: 'app-install-001' } },
            update: {},
            create: {
                networkId: adgateNetwork.id,
                externalId: 'app-install-001',
                name: 'Download Mobile Game',
                type: 'APP_INSTALL',
                title: 'Try This New Mobile Game',
                description: 'Download and play to level 5 to earn credits',
                instructions: '1. Download the app\\n2. Create an account\\n3. Play until you reach level 5\\n4. Credits will be added automatically',
                payoutAmount: new Decimal(100),
                userPayout: new Decimal(70),
                platformPayout: new Decimal(30),
                category: 'games',
                dailyLimit: 1,
                userLifetimeLimit: 1,
                targetUrl: 'https://example.com/app?id=game001',
                minViewDuration: 10,
                requiresClick: true,
                requiresCompletion: true,
                disclaimer: 'This is a sponsored app download. Only install if genuinely interested. Credits awarded after reaching level 5.',
                isActive: true,
            },
        }),

        // Video Reward
        prisma.adUnit.upsert({
            where: { networkId_externalId: { networkId: offertoroNetwork.id, externalId: 'video-001' } },
            update: {},
            create: {
                networkId: offertoroNetwork.id,
                externalId: 'video-001',
                name: 'Watch Video',
                type: 'VIDEO_REWARD',
                title: 'Watch a Short Video',
                description: 'Watch a 30-second video advertisement',
                instructions: 'Watch the complete video without skipping to earn credits',
                payoutAmount: new Decimal(5),
                userPayout: new Decimal(3.5),
                platformPayout: new Decimal(1.5),
                category: 'videos',
                dailyLimit: 10,
                userLifetimeLimit: 100,
                targetUrl: 'https://example.com/video?id=001',
                minViewDuration: 30,
                requiresClick: false,
                requiresCompletion: true,
                disclaimer: 'This is a sponsored video. Watch completely to earn credits.',
                isActive: true,
            },
        }),

        // Newsletter Signup (Direct Sponsor)
        prisma.adUnit.upsert({
            where: { networkId_externalId: { networkId: demoNetwork.id, externalId: 'newsletter-001' } },
            update: {},
            create: {
                networkId: demoNetwork.id,
                externalId: 'newsletter-001',
                name: 'Newsletter Signup',
                type: 'OFFER_WALL',
                title: 'Subscribe to Tech Newsletter',
                description: 'Get weekly tech news delivered to your inbox',
                instructions: '1. Enter your email\\n2. Confirm subscription\\n3. You may unsubscribe anytime',
                payoutAmount: new Decimal(20),
                userPayout: new Decimal(14),
                platformPayout: new Decimal(6),
                category: 'signups',
                dailyLimit: 1,
                userLifetimeLimit: 1,
                targetUrl: 'https://example.com/newsletter',
                minViewDuration: 5,
                requiresClick: true,
                requiresCompletion: true,
                disclaimer: 'You are signing up for a newsletter. You can unsubscribe at any time. Credits awarded after email confirmation.',
                isActive: true,
            },
        }),
    ]);

    console.log(`Created ${adUnits.length} ad units`);

    console.log('Seeding complete!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
