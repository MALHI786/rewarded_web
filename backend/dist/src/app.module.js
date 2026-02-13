"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const config_1 = require("@nestjs/config");
const throttler_1 = require("@nestjs/throttler");
const common_2 = require("./common");
const auth_1 = require("./modules/auth");
const rewards_1 = require("./modules/rewards");
const wallet_1 = require("./modules/wallet");
const marketplace_1 = require("./modules/marketplace");
const admin_1 = require("./modules/admin");
const fraud_1 = require("./modules/fraud");
const ads_1 = require("./modules/ads");
const analytics_1 = require("./modules/analytics");
const compliance_1 = require("./modules/compliance");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                envFilePath: '.env',
            }),
            throttler_1.ThrottlerModule.forRoot([
                {
                    name: 'short',
                    ttl: 1000,
                    limit: 10,
                },
                {
                    name: 'medium',
                    ttl: 10000,
                    limit: 50,
                },
                {
                    name: 'long',
                    ttl: 60000,
                    limit: 100,
                },
            ]),
            common_2.CommonModule,
            auth_1.AuthModule,
            rewards_1.RewardsModule,
            wallet_1.WalletModule,
            marketplace_1.MarketplaceModule,
            admin_1.AdminModule,
            fraud_1.FraudModule,
            ads_1.AdsModule,
            analytics_1.AnalyticsModule,
            compliance_1.ComplianceModule,
        ],
        providers: [
            {
                provide: core_1.APP_GUARD,
                useClass: auth_1.JwtAuthGuard,
            },
            {
                provide: core_1.APP_GUARD,
                useClass: throttler_1.ThrottlerGuard,
            },
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map