"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseNetworkAdapter = void 0;
const crypto_1 = require("crypto");
const common_1 = require("@nestjs/common");
class BaseNetworkAdapter {
    config = null;
    logger;
    constructor() {
        this.logger = new common_1.Logger(this.constructor.name);
    }
    async initialize(config) {
        this.config = config;
        this.logger.log(`Initialized ${this.networkName} adapter`);
    }
    verifyHmacSignature(data, signature, secret) {
        if (!signature || !secret)
            return false;
        const expectedSignature = (0, crypto_1.createHmac)('sha256', secret)
            .update(data)
            .digest('hex');
        return signature.toLowerCase() === expectedSignature.toLowerCase();
    }
    buildQueryString(params) {
        return Object.entries(params)
            .filter(([_, v]) => v != null)
            .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
            .join('&');
    }
}
exports.BaseNetworkAdapter = BaseNetworkAdapter;
//# sourceMappingURL=base-adapter.js.map