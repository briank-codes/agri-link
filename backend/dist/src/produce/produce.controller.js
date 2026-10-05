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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProduceController = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const produce_service_1 = require("./produce.service");
const create_produce_dto_1 = require("./dto/create-produce.dto");
const update_produce_dto_1 = require("./dto/update-produce.dto");
const query_produce_dto_1 = require("./dto/query-produce.dto");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../auth/guards/roles.guard");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
let ProduceController = class ProduceController {
    produce;
    constructor(produce) {
        this.produce = produce;
    }
    create(user, dto) {
        return this.produce.create(user.id, dto);
    }
    findAll(q) {
        return this.produce.findAll(q);
    }
    findMine(user, q) {
        return this.produce.findMine(user.id, q);
    }
    findOne(id) {
        return this.produce.findOne(id);
    }
    update(id, user, dto) {
        return this.produce.update(id, user.id, dto);
    }
    remove(id, user) {
        return this.produce.remove(id, user.id);
    }
};
exports.ProduceController = ProduceController;
__decorate([
    (0, common_1.Post)(),
    (0, roles_decorator_1.Roles)(client_1.Role.FARMER),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, create_produce_dto_1.CreateProduceDto]),
    __metadata("design:returntype", void 0)
], ProduceController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [query_produce_dto_1.QueryProduceDto]),
    __metadata("design:returntype", void 0)
], ProduceController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('my-produce'),
    (0, roles_decorator_1.Roles)(client_1.Role.FARMER),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, query_produce_dto_1.QueryProduceDto]),
    __metadata("design:returntype", void 0)
], ProduceController.prototype, "findMine", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ProduceController.prototype, "findOne", null);
__decorate([
    (0, common_1.Put)(':id'),
    (0, roles_decorator_1.Roles)(client_1.Role.FARMER),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, update_produce_dto_1.UpdateProduceDto]),
    __metadata("design:returntype", void 0)
], ProduceController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, roles_decorator_1.Roles)(client_1.Role.FARMER),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], ProduceController.prototype, "remove", null);
exports.ProduceController = ProduceController = __decorate([
    (0, common_1.Controller)('produce'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [produce_service_1.ProduceService])
], ProduceController);
//# sourceMappingURL=produce.controller.js.map