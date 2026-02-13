import { OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma.service';
import { IAdNetworkAdapter, AdNetworkConfig } from '../types';
import { CPANetworkAdapter } from './cpa-network.adapter';
import { DirectSponsorAdapter } from './direct-sponsor.adapter';
export declare class AdNetworkRegistry implements OnModuleInit {
    private prisma;
    private cpaAdapter;
    private directSponsorAdapter;
    private readonly logger;
    private adapters;
    constructor(prisma: PrismaService, cpaAdapter: CPANetworkAdapter, directSponsorAdapter: DirectSponsorAdapter);
    onModuleInit(): Promise<void>;
    loadNetworkConfigs(): Promise<void>;
    getAdapter(networkName: string): IAdNetworkAdapter | undefined;
    private getAdapterForType;
    registerNetwork(config: AdNetworkConfig): Promise<void>;
    getRegisteredNetworks(): string[];
    reloadNetwork(networkName: string): Promise<void>;
}
