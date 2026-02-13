/**
 * Ad Network Adapter Registry
 * 
 * WHY: Central registry for all ad network adapters.
 * Allows dynamic selection of the correct adapter based on network type.
 * 
 * New networks can be added without changing core business logic.
 */

import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma.service';
import { IAdNetworkAdapter, AdNetworkType, AdNetworkConfig } from '../types';
import { CPANetworkAdapter } from './cpa-network.adapter';
import { DirectSponsorAdapter } from './direct-sponsor.adapter';

@Injectable()
export class AdNetworkRegistry implements OnModuleInit {
    private readonly logger = new Logger(AdNetworkRegistry.name);
    private adapters: Map<string, IAdNetworkAdapter> = new Map();

    constructor(
        private prisma: PrismaService,
        private cpaAdapter: CPANetworkAdapter,
        private directSponsorAdapter: DirectSponsorAdapter,
    ) {}

    /**
     * Initialize adapters on module startup
     */
    async onModuleInit(): Promise<void> {
        await this.loadNetworkConfigs();
    }

    /**
     * Load network configurations from database and initialize adapters
     */
    async loadNetworkConfigs(): Promise<void> {
        const networks = await this.prisma.adNetwork.findMany({
            where: { isActive: true },
        });

        for (const network of networks) {
            const config: AdNetworkConfig = {
                networkId: network.id,
                name: network.name,
                type: network.type as AdNetworkType,
                apiEndpoint: network.apiEndpoint || undefined,
                apiKey: network.apiKey || undefined,
                secretKey: network.secretKey || undefined,
                publisherId: network.publisherId || undefined,
                postbackSecret: network.postbackSecret || undefined,
                isTestMode: network.isTestMode,
            };

            const adapter = this.getAdapterForType(network.type as AdNetworkType);
            await adapter.initialize(config);
            this.adapters.set(network.name, adapter);

            this.logger.log(`Registered adapter for network: ${network.name} (${network.type})`);
        }

        this.logger.log(`Loaded ${this.adapters.size} ad network adapters`);
    }

    /**
     * Get adapter instance for a network by name
     */
    getAdapter(networkName: string): IAdNetworkAdapter | undefined {
        return this.adapters.get(networkName);
    }

    /**
     * Get adapter for a network type
     */
    private getAdapterForType(type: AdNetworkType): IAdNetworkAdapter {
        switch (type) {
            case AdNetworkType.CPA_NETWORK:
                // Return new instance for each network
                return new CPANetworkAdapter();
            case AdNetworkType.DIRECT_SPONSOR:
                return new DirectSponsorAdapter();
            case AdNetworkType.ADSENSE:
            case AdNetworkType.AFFILIATE:
                // Use CPA adapter as fallback
                return new CPANetworkAdapter();
            default:
                return new CPANetworkAdapter();
        }
    }

    /**
     * Register a new network at runtime
     */
    async registerNetwork(config: AdNetworkConfig): Promise<void> {
        const adapter = this.getAdapterForType(config.type);
        await adapter.initialize(config);
        this.adapters.set(config.name, adapter);
        this.logger.log(`Registered new adapter: ${config.name}`);
    }

    /**
     * Get all registered network names
     */
    getRegisteredNetworks(): string[] {
        return Array.from(this.adapters.keys());
    }

    /**
     * Reload a specific network's configuration
     */
    async reloadNetwork(networkName: string): Promise<void> {
        const network = await this.prisma.adNetwork.findUnique({
            where: { name: networkName },
        });

        if (!network) {
            this.adapters.delete(networkName);
            return;
        }

        const config: AdNetworkConfig = {
            networkId: network.id,
            name: network.name,
            type: network.type as AdNetworkType,
            apiEndpoint: network.apiEndpoint || undefined,
            apiKey: network.apiKey || undefined,
            secretKey: network.secretKey || undefined,
            publisherId: network.publisherId || undefined,
            postbackSecret: network.postbackSecret || undefined,
            isTestMode: network.isTestMode,
        };

        const adapter = this.getAdapterForType(network.type as AdNetworkType);
        await adapter.initialize(config);
        this.adapters.set(network.name, adapter);
    }
}
