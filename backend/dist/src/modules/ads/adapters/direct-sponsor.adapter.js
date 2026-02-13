"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DirectSponsorAdapter = void 0;
const common_1 = require("@nestjs/common");
const base_adapter_1 = require("./base-adapter");
const types_1 = require("../types");
let DirectSponsorAdapter = class DirectSponsorAdapter extends base_adapter_1.BaseNetworkAdapter {
    networkType = types_1.AdNetworkType.DIRECT_SPONSOR;
    networkName = 'Direct Sponsor';
    async validatePostback(data, signature) {
        if (!data.subId || !data.transactionId) {
            return {
                isValid: false,
                isSignatureValid: false,
                isDuplicate: false,
                reason: 'Missing required fields',
            };
        }
        if (this.config?.secretKey && signature) {
            const isValid = this.verifyHmacSignature(JSON.stringify({ subId: data.subId, transactionId: data.transactionId, payout: data.payout }), signature, this.config.secretKey);
            if (!isValid) {
                return {
                    isValid: false,
                    isSignatureValid: false,
                    isDuplicate: false,
                    reason: 'Invalid signature',
                };
            }
        }
        return {
            isValid: true,
            isSignatureValid: true,
            isDuplicate: false,
        };
    }
    generateTrackingUrl(adUnit, userId, sessionId) {
        if (!adUnit.targetUrl) {
            throw new Error('Ad unit has no target URL');
        }
        const params = {
            ref: userId,
            sid: sessionId,
            campaign: adUnit.externalId,
        };
        const queryString = this.buildQueryString(params);
        const separator = adUnit.targetUrl.includes('?') ? '&' : '?';
        return `${adUnit.targetUrl}${separator}${queryString}`;
    }
};
exports.DirectSponsorAdapter = DirectSponsorAdapter;
exports.DirectSponsorAdapter = DirectSponsorAdapter = __decorate([
    (0, common_1.Injectable)()
], DirectSponsorAdapter);
//# sourceMappingURL=direct-sponsor.adapter.js.map