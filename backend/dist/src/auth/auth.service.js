"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const client_1 = require("@prisma/client");
const bcrypt = __importStar(require("bcrypt"));
const prisma_service_1 = require("../prisma/prisma.service");
const publicUserSelect = {
    id: true,
    email: true,
    phone: true,
    fullName: true,
    role: true,
    isVerified: true,
    createdAt: true,
};
let AuthService = class AuthService {
    prisma;
    jwt;
    constructor(prisma, jwt) {
        this.prisma = prisma;
        this.jwt = jwt;
    }
    signToken(user) {
        return this.jwt.sign({ sub: user.id, email: user.email, role: user.role });
    }
    async register(dto) {
        const existing = await this.prisma.user.findFirst({
            where: { OR: [{ email: dto.email }, ...(dto.phone ? [{ phone: dto.phone }] : [])] },
            select: { email: true },
        });
        if (existing) {
            throw new common_1.ConflictException('An account with this email or phone already exists');
        }
        const password = await bcrypt.hash(dto.password, 10);
        const role = dto.role;
        const user = await this.prisma.user.create({
            data: {
                email: dto.email,
                phone: dto.phone,
                fullName: dto.fullName,
                password,
                role,
                farmerProfile: role === client_1.Role.FARMER
                    ? { create: { county: dto.county, location: dto.location } }
                    : undefined,
                buyerProfile: role === client_1.Role.BUYER
                    ? { create: { county: dto.county, businessName: dto.businessName } }
                    : undefined,
                agrovetProfile: role === client_1.Role.AGROVET
                    ? {
                        create: {
                            shopName: dto.shopName,
                            county: dto.county,
                            location: dto.location,
                        },
                    }
                    : undefined,
            },
            select: publicUserSelect,
        });
        return { user, accessToken: this.signToken(user) };
    }
    async login(dto) {
        const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
        const valid = user ? await bcrypt.compare(dto.password, user.password) : false;
        if (!user || !valid || !user.isActive) {
            throw new common_1.UnauthorizedException('Invalid email or password');
        }
        const { password: _pw, ...safeUser } = user;
        return { user: safeUser, accessToken: this.signToken(user) };
    }
    async me(userId) {
        return this.prisma.user.findUnique({
            where: { id: userId },
            select: {
                ...publicUserSelect,
                farmerProfile: true,
                buyerProfile: true,
                agrovetProfile: true,
            },
        });
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService, jwt_1.JwtService])
], AuthService);
//# sourceMappingURL=auth.service.js.map