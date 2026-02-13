"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ComplianceModule = void 0;
const common_1 = require("@nestjs/common");
const compliance_controller_1 = require("./compliance.controller");
const production_safety_service_1 = require("./production-safety.service");
const compliance_guards_service_1 = require("./compliance-guards.service");
const withdrawal_compliance_service_1 = require("./withdrawal-compliance.service");
const network_compliance_service_1 = require("./network-compliance.service");
const user_notices_service_1 = require("./user-notices.service");
const common_module_1 = require("../../common/common.module");
let ComplianceModule = class ComplianceModule {
};
exports.ComplianceModule = ComplianceModule;
exports.ComplianceModule = ComplianceModule = __decorate([
    (0, common_1.Module)({
        imports: [common_module_1.CommonModule],
        controllers: [compliance_controller_1.ComplianceController],
        providers: [
            production_safety_service_1.ProductionSafetyService,
            compliance_guards_service_1.ComplianceGuardsService,
            withdrawal_compliance_service_1.WithdrawalComplianceService,
            network_compliance_service_1.CPAPostbackValidator,
            network_compliance_service_1.AdSenseComplianceService,
            user_notices_service_1.UserNoticesService,
        ],
        exports: [
            production_safety_service_1.ProductionSafetyService,
            compliance_guards_service_1.ComplianceGuardsService,
            withdrawal_compliance_service_1.WithdrawalComplianceService,
            network_compliance_service_1.CPAPostbackValidator,
            network_compliance_service_1.AdSenseComplianceService,
            user_notices_service_1.UserNoticesService,
        ],
    })
], ComplianceModule);
//# sourceMappingURL=compliance.module.js.map