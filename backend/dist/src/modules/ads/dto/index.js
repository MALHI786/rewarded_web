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
Object.defineProperty(exports, "__esModule", { value: true });
exports.EarningsTransparencyResponseDto = exports.RateLimitStatusResponseDto = exports.RewardHistoryResponseDto = exports.RewardClaimResponseDto = exports.RewardSummaryResponseDto = exports.AdEventResponseDto = exports.AdDisplayResponseDto = exports.GetRewardHistoryQueryDto = exports.GetAdUnitsQueryDto = exports.RecordAdCompletionDto = exports.RecordAdClickDto = exports.StartAdSessionDto = void 0;
const class_validator_1 = require("class-validator");
const types_1 = require("../types");
class StartAdSessionDto {
    adUnitId;
    deviceFingerprint;
}
exports.StartAdSessionDto = StartAdSessionDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], StartAdSessionDto.prototype, "adUnitId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], StartAdSessionDto.prototype, "deviceFingerprint", void 0);
class RecordAdClickDto {
    adUnitId;
    sessionId;
    viewDuration;
    deviceFingerprint;
}
exports.RecordAdClickDto = RecordAdClickDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], RecordAdClickDto.prototype, "adUnitId", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RecordAdClickDto.prototype, "sessionId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], RecordAdClickDto.prototype, "viewDuration", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RecordAdClickDto.prototype, "deviceFingerprint", void 0);
class RecordAdCompletionDto {
    adUnitId;
    sessionId;
    deviceFingerprint;
}
exports.RecordAdCompletionDto = RecordAdCompletionDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], RecordAdCompletionDto.prototype, "adUnitId", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RecordAdCompletionDto.prototype, "sessionId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RecordAdCompletionDto.prototype, "deviceFingerprint", void 0);
class GetAdUnitsQueryDto {
    category;
    type;
    page;
    limit;
}
exports.GetAdUnitsQueryDto = GetAdUnitsQueryDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], GetAdUnitsQueryDto.prototype, "category", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(types_1.AdUnitType),
    __metadata("design:type", String)
], GetAdUnitsQueryDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], GetAdUnitsQueryDto.prototype, "page", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(50),
    __metadata("design:type", Number)
], GetAdUnitsQueryDto.prototype, "limit", void 0);
class GetRewardHistoryQueryDto {
    status;
    page;
    limit;
}
exports.GetRewardHistoryQueryDto = GetRewardHistoryQueryDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(types_1.RewardStatus),
    __metadata("design:type", String)
], GetRewardHistoryQueryDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], GetRewardHistoryQueryDto.prototype, "page", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Number)
], GetRewardHistoryQueryDto.prototype, "limit", void 0);
class AdDisplayResponseDto {
    adUnit;
    disclaimer;
    sponsorLabel;
    sessionId;
    trackingUrl;
    policyReminder;
}
exports.AdDisplayResponseDto = AdDisplayResponseDto;
class AdEventResponseDto {
    success;
    isValid;
    fraudScore;
    reason;
    rewardClaimId;
    pendingAmount;
}
exports.AdEventResponseDto = AdEventResponseDto;
class RewardSummaryResponseDto {
    available;
    pending;
    lifetime;
    todayEarned;
    thisWeekEarned;
    thisMonthEarned;
    pendingClaims;
    totalClaims;
    rejectedClaims;
    platformCutPercent;
    userSharePercent;
}
exports.RewardSummaryResponseDto = RewardSummaryResponseDto;
class RewardClaimResponseDto {
    id;
    grossAmount;
    platformCut;
    userAmount;
    status;
    pendingAt;
    confirmedAt;
    creditedAt;
    rejectionReason;
    adUnitName;
    networkName;
}
exports.RewardClaimResponseDto = RewardClaimResponseDto;
class RewardHistoryResponseDto {
    claims;
    total;
    page;
    pages;
}
exports.RewardHistoryResponseDto = RewardHistoryResponseDto;
class RateLimitStatusResponseDto {
    views;
    clicks;
    completions;
}
exports.RateLimitStatusResponseDto = RateLimitStatusResponseDto;
class EarningsTransparencyResponseDto {
    example;
    disclosure;
}
exports.EarningsTransparencyResponseDto = EarningsTransparencyResponseDto;
//# sourceMappingURL=index.js.map