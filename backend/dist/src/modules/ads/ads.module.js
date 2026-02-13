"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdsModule = void 0;
const common_1 = require("@nestjs/common");
const ads_controller_1 = require("./ads.controller");
const ad_event_service_1 = require("./services/ad-event.service");
const reward_lifecycle_service_1 = require("./services/reward-lifecycle.service");
const rate_limiting_service_1 = require("./services/rate-limiting.service");
const ad_fraud_service_1 = require("./services/ad-fraud.service");
const cpa_network_adapter_1 = require("./adapters/cpa-network.adapter");
const direct_sponsor_adapter_1 = require("./adapters/direct-sponsor.adapter");
const network_registry_1 = require("./adapters/network-registry");
const common_module_1 = require("../../common/common.module");
const wallet_module_1 = require("../wallet/wallet.module");
let AdsModule = class AdsModule {
};
exports.AdsModule = AdsModule;
exports.AdsModule = AdsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            common_module_1.CommonModule,
            wallet_module_1.WalletModule,
        ],
        controllers: [ads_controller_1.AdsController],
        providers: [
            ad_event_service_1.AdEventService,
            reward_lifecycle_service_1.RewardLifecycleService,
            rate_limiting_service_1.RateLimitingService,
            ad_fraud_service_1.AdFraudService,
            cpa_network_adapter_1.CPANetworkAdapter,
            direct_sponsor_adapter_1.DirectSponsorAdapter,
            network_registry_1.AdNetworkRegistry,
        ],
        exports: [
            ad_event_service_1.AdEventService,
            reward_lifecycle_service_1.RewardLifecycleService,
            rate_limiting_service_1.RateLimitingService,
            ad_fraud_service_1.AdFraudService,
            network_registry_1.AdNetworkRegistry,
        ],
    })
], AdsModule);
//# sourceMappingURL=ads.module.js.map