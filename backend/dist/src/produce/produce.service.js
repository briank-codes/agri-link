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
exports.ProduceService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const farmerInclude = {
    farmer: { select: { id: true, fullName: true, isVerified: true } },
};
let ProduceService = class ProduceService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    create(farmerId, dto) {
        return this.prisma.produce.create({
            data: { ...dto, farmerId },
            include: farmerInclude,
        });
    }
    findAll(q) {
        return this.paginate(this.buildWhere(q, { isAvailable: true, quantity: { gt: 0 } }), q);
    }
    findMine(farmerId, q) {
        return this.paginate(this.buildWhere(q, { farmerId }), q);
    }
    async findOne(id) {
        const produce = await this.prisma.produce.findUnique({
            where: { id },
            include: farmerInclude,
        });
        if (!produce)
            throw new common_1.NotFoundException('Produce not found');
        return produce;
    }
    async update(id, farmerId, dto) {
        await this.assertOwner(id, farmerId);
        return this.prisma.produce.update({
            where: { id },
            data: dto,
            include: farmerInclude,
        });
    }
    async remove(id, farmerId) {
        await this.assertOwner(id, farmerId);
        const used = await this.prisma.orderItem.count({ where: { produceId: id } });
        if (used > 0) {
            await this.prisma.produce.update({ where: { id }, data: { isAvailable: false } });
            return { deleted: false, archived: true, message: 'Has past orders, so it was hidden from the marketplace instead' };
        }
        await this.prisma.produce.delete({ where: { id } });
        return { deleted: true };
    }
    async assertOwner(id, farmerId) {
        const produce = await this.prisma.produce.findUnique({
            where: { id },
            select: { farmerId: true },
        });
        if (!produce)
            throw new common_1.NotFoundException('Produce not found');
        if (produce.farmerId !== farmerId) {
            throw new common_1.ForbiddenException('You can only modify your own produce');
        }
    }
    buildWhere(q, base) {
        const where = { ...base };
        if (q.crop)
            where.cropType = { contains: q.crop, mode: 'insensitive' };
        if (q.county)
            where.county = q.county;
        if (q.minPrice !== undefined || q.maxPrice !== undefined) {
            where.price = { gte: q.minPrice, lte: q.maxPrice };
        }
        if (q.search) {
            where.OR = [
                { cropType: { contains: q.search, mode: 'insensitive' } },
                { county: { contains: q.search, mode: 'insensitive' } },
                { location: { contains: q.search, mode: 'insensitive' } },
                { description: { contains: q.search, mode: 'insensitive' } },
            ];
        }
        return where;
    }
    async paginate(where, q) {
        const page = q.page ?? 1;
        const limit = q.limit ?? 12;
        const orderBy = q.sort === 'price_asc' ? { price: 'asc' }
            : q.sort === 'price_desc' ? { price: 'desc' }
                : { createdAt: 'desc' };
        const [total, data] = await this.prisma.$transaction([
            this.prisma.produce.count({ where }),
            this.prisma.produce.findMany({
                where,
                orderBy,
                skip: (page - 1) * limit,
                take: limit,
                include: farmerInclude,
            }),
        ]);
        return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
    }
};
exports.ProduceService = ProduceService;
exports.ProduceService = ProduceService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ProduceService);
//# sourceMappingURL=produce.service.js.map