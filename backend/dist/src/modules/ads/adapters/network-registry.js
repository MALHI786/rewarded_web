"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var AdNetworkRegistry_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdNetworkRegistry = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../../common/prisma.service");
const types_1 = require("../types");
const cpa_network_adapter_1 = require("./cpa-network.adapter");
const direct_sponsor_adapter_1 = require("./direct-sponsor.adapter");
let AdNetworkRegistry = AdNetworkRegistry_1 = class AdNetworkRegistry {
    prisma;
    cpaAdapter;
    directSponsorAdapter;
    logger = new common_1.Logger(AdNetworkRegistry_1.name);
    adapters = new Map();
    constructor(prisma, cpaAdapter, directSponsorAdapter) {
        this.prisma = prisma;
        this.cpaAdapter = cpaAdapter;
        this.directSponsorAdapter = directSponsorAdapter;
    }
    async onModuleInit() {
        await this.loadNetworkConfigs();
    }
    async loadNetworkConfigs() {
        const networks = await this.prisma.adNetwork.findMany({
            where: { isActive: true },
        });
        for (const network of networks) {
            const config = {
                networkId: network.id,
                name: network.name,
                type: network.type,
                apiEndpoint: network.apiEndpoint || undefined,
                apiKey: network.apiKey || undefined,
                secretKey: network.secretKey || undefined,
                publisherId: network.publisherId || undefined,
                postbackSecret: network.postbackSecret || undefined,
                isTestMode: network.isTestMode,
            };
            const adapter = this.getAdapterForType(network.type);
            await adapter.initialize(config);
            this.adapters.set(network.name, adapter);
            this.logger.log(`Registered adapter for network: ${network.name} (${network.type})`);
        }
        this.logger.log(`Loaded ${this.adapters.size} ad network adapters`);
    }
    getAdapter(networkName) {
        return this.adapters.get(networkName);
    }
    getAdapterForType(type) {
        switch (type) {
            case types_1.AdNetworkType.CPA_NETWORK:
                return new cpa_network_adapter_1.CPANetworkAdapter();
            case types_1.AdNetworkType.DIRECT_SPONSOR:
                return new direct_sponsor_adapter_1.DirectSponsorAdapter();
            case types_1.AdNetworkType.ADSENSE:
            case types_1.AdNetworkType.AFFILIATE:
                return new cpa_network_adapter_1.CPANetworkAdapter();
            default:
                return new cpa_network_adapter_1.CPANetworkAdapter();
        }
    }
    async registerNetwork(config) {
        const adapter = this.getAdapterForType(config.type);
        await adapter.initialize(config);
        this.adapters.set(config.name, adapter);
        this.logger.log(`Registered new adapter: ${config.name}`);
    }
    getRegisteredNetworks() {
        return Array.from(this.adapters.keys());
    }
    async reloadNetwork(networkName) {
        const network = await this.prisma.adNetwork.findUnique({
            where: { name: networkName },
        });
        if (!network) {
            this.adapters.delete(networkName);
            return;
        }
        const config = {
            networkId: network.id,
            name: network.name,
            type: network.type,
            apiEndpoint: network.apiEndpoint || undefined,
            apiKey: network.apiKey || undefined,
            secretKey: network.secretKey || undefined,
            publisherId: network.publisherId || undefined,
            postbackSecret: network.postbackSecret || undefined,
            isTestMode: network.isTestMode,
        };
        const adapter = this.getAdapterForType(network.type);
        await adapter.initialize(config);
        this.adapters.set(network.name, adapter);
    }
};
exports.AdNetworkRegistry = AdNetworkRegistry;
exports.AdNetworkRegistry = AdNetworkRegistry = AdNetworkRegistry_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        cpa_network_adapter_1.CPANetworkAdapter,
        direct_sponsor_adapter_1.DirectSponsorAdapter])
], AdNetworkRegistry);
//# sourceMappingURL=network-registry.js.map