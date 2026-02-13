"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CPANetworkAdapter = void 0;
const common_1 = require("@nestjs/common");
const base_adapter_1 = require("./base-adapter");
const types_1 = require("../types");
const crypto_1 = require("crypto");
let CPANetworkAdapter = class CPANetworkAdapter extends base_adapter_1.BaseNetworkAdapter {
    networkType = types_1.AdNetworkType.CPA_NETWORK;
    networkName = 'CPA Network';
    NETWORK_CONFIGS = {
        adgate: {
            signatureField: 'signature',
            signatureMethod: 'md5',
            signatureData: (data) => `${data.transactionId}${data.subId}${data.payout}`,
        },
        offertoro: {
            signatureField: 'sig',
            signatureMethod: 'md5',
            signatureData: (data) => `${data.transactionId}${this.config?.secretKey}`,
        },
        cpalead: {
            signatureField: 'password',
            signatureMethod: 'plain',
            signatureData: () => '',
        },
        adscend: {
            signatureField: 'signature',
            signatureMethod: 'md5',
            signatureData: (data) => `${data.offerId}:${data.payout}:${this.config?.secretKey}`,
        },
        generic: {
            signatureField: 'signature',
            signatureMethod: 'plain',
            signatureData: () => '',
        },
    };
    async initialize(config) {
        await super.initialize(config);
        if (!config.secretKey && !config.isTestMode) {
            this.logger.warn(`No secret key configured for ${config.name}. Signature verification may fail.`);
        }
    }
    async validatePostback(data, signature) {
        if (this.config?.isTestMode) {
            this.logger.warn('Test mode: Accepting postback without signature verification');
            return { isValid: true, isSignatureValid: true, isDuplicate: false };
        }
        if (!data.subId || !data.transactionId || !data.payout) {
            return {
                isValid: false,
                isSignatureValid: false,
                isDuplicate: false,
                reason: 'Missing required fields (subId, transactionId, or payout)',
            };
        }
        if (data.payout <= 0) {
            return {
                isValid: false,
                isSignatureValid: false,
                isDuplicate: false,
                reason: 'Invalid payout amount',
            };
        }
        const networkConfig = this.NETWORK_CONFIGS[this.config?.name?.toLowerCase() || 'generic'];
        const isSignatureValid = this.verifyNetworkSignature(data, signature, networkConfig);
        if (!isSignatureValid && this.config?.secretKey) {
            return {
                isValid: false,
                isSignatureValid: false,
                isDuplicate: false,
                reason: 'Invalid postback signature',
            };
        }
        return {
            isValid: true,
            isSignatureValid,
            isDuplicate: false,
        };
    }
    generateTrackingUrl(adUnit, userId, sessionId) {
        if (!adUnit.targetUrl) {
            throw new Error('Ad unit has no target URL');
        }
        const params = {
            subId: userId,
            sessionId,
            adUnitId: adUnit.externalId,
        };
        if (this.config?.publisherId) {
            params.pubId = this.config.publisherId;
        }
        const queryString = this.buildQueryString(params);
        const separator = adUnit.targetUrl.includes('?') ? '&' : '?';
        return `${adUnit.targetUrl}${separator}${queryString}`;
    }
    parseNetworkPostback(rawData, networkName) {
        const fieldMappings = {
            adgate: {
                subId: 'subid',
                transactionId: 'transaction_id',
                payout: 'points',
                offerId: 'offer_id',
            },
            offertoro: {
                subId: 'user_id',
                transactionId: 'trans_id',
                payout: 'amount',
                offerId: 'offer_id',
            },
            cpalead: {
                subId: 'subid',
                transactionId: 'lead_id',
                payout: 'payout',
                offerId: 'offer',
            },
            adscend: {
                subId: 'subid1',
                transactionId: 'click_id',
                payout: 'currency_amount',
                offerId: 'offer_id',
            },
        };
        const mapping = fieldMappings[networkName.toLowerCase()] || {};
        return {
            subId: rawData[mapping.subId] || rawData.subId || rawData.sub_id || rawData.user_id,
            transactionId: rawData[mapping.transactionId] || rawData.transactionId || rawData.transaction_id,
            payout: parseFloat(rawData[mapping.payout] || rawData.payout || rawData.amount || '0'),
            offerId: rawData[mapping.offerId] || rawData.offerId || rawData.offer_id,
            status: rawData.status || 'completed',
            signature: rawData.signature || rawData.sig || rawData.hash,
            rawData,
        };
    }
    verifyNetworkSignature(data, signature, config) {
        if (!signature || !this.config?.secretKey) {
            return !this.config?.secretKey;
        }
        const dataString = config.signatureData(data);
        switch (config.signatureMethod) {
            case 'md5':
                const md5Hash = (0, crypto_1.createHash)('md5')
                    .update(dataString + this.config.secretKey)
                    .digest('hex');
                return signature.toLowerCase() === md5Hash.toLowerCase();
            case 'sha1':
                const sha1Hash = (0, crypto_1.createHash)('sha1')
                    .update(dataString + this.config.secretKey)
                    .digest('hex');
                return signature.toLowerCase() === sha1Hash.toLowerCase();
            case 'hmac':
                return this.verifyHmacSignature(dataString, signature, this.config.secretKey);
            case 'plain':
                return signature === this.config.secretKey;
            default:
                return false;
        }
    }
};
exports.CPANetworkAdapter = CPANetworkAdapter;
exports.CPANetworkAdapter = CPANetworkAdapter = __decorate([
    (0, common_1.Injectable)()
], CPANetworkAdapter);
//# sourceMappingURL=cpa-network.adapter.js.map