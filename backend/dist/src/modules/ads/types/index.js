"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdUnitType = exports.RewardStatus = exports.AdEventType = exports.AdNetworkType = void 0;
var AdNetworkType;
(function (AdNetworkType) {
    AdNetworkType["ADSENSE"] = "ADSENSE";
    AdNetworkType["CPA_NETWORK"] = "CPA_NETWORK";
    AdNetworkType["DIRECT_SPONSOR"] = "DIRECT_SPONSOR";
    AdNetworkType["AFFILIATE"] = "AFFILIATE";
})(AdNetworkType || (exports.AdNetworkType = AdNetworkType = {}));
var AdEventType;
(function (AdEventType) {
    AdEventType["AD_VIEW"] = "AD_VIEW";
    AdEventType["AD_CLICK"] = "AD_CLICK";
    AdEventType["AD_COMPLETION"] = "AD_COMPLETION";
    AdEventType["AD_CONVERSION"] = "AD_CONVERSION";
})(AdEventType || (exports.AdEventType = AdEventType = {}));
var RewardStatus;
(function (RewardStatus) {
    RewardStatus["PENDING"] = "PENDING";
    RewardStatus["VALIDATING"] = "VALIDATING";
    RewardStatus["CONFIRMED"] = "CONFIRMED";
    RewardStatus["CREDITED"] = "CREDITED";
    RewardStatus["REJECTED"] = "REJECTED";
    RewardStatus["CLAWED_BACK"] = "CLAWED_BACK";
})(RewardStatus || (exports.RewardStatus = RewardStatus = {}));
var AdUnitType;
(function (AdUnitType) {
    AdUnitType["DISPLAY_BANNER"] = "DISPLAY_BANNER";
    AdUnitType["VIDEO_REWARD"] = "VIDEO_REWARD";
    AdUnitType["INTERSTITIAL"] = "INTERSTITIAL";
    AdUnitType["NATIVE"] = "NATIVE";
    AdUnitType["OFFER_WALL"] = "OFFER_WALL";
    AdUnitType["SURVEY"] = "SURVEY";
    AdUnitType["APP_INSTALL"] = "APP_INSTALL";
})(AdUnitType || (exports.AdUnitType = AdUnitType = {}));
//# sourceMappingURL=index.js.map