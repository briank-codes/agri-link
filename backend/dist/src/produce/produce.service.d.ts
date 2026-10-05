import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProduceDto } from './dto/create-produce.dto';
import { UpdateProduceDto } from './dto/update-produce.dto';
import { QueryProduceDto } from './dto/query-produce.dto';
export declare class ProduceService {
    private prisma;
    constructor(prisma: PrismaService);
    create(farmerId: string, dto: CreateProduceDto): Prisma.Prisma__ProduceClient<{
        farmer: {
            id: string;
            fullName: string;
            isVerified: boolean;
        };
    } & {
        id: string;
        cropType: string;
        quantity: Prisma.Decimal;
        unit: import("@prisma/client").$Enums.Unit;
        price: Prisma.Decimal;
        location: string;
        county: string;
        imageUrl: string | null;
        description: string | null;
        isAvailable: boolean;
        createdAt: Date;
        updatedAt: Date;
        farmerId: string;
    }, never, import("@prisma/client/runtime/library").DefaultArgs, Prisma.PrismaClientOptions>;
    findAll(q: QueryProduceDto): Promise<{
        data: ({
            farmer: {
                id: string;
                fullName: string;
                isVerified: boolean;
            };
        } & {
            id: string;
            cropType: string;
            quantity: Prisma.Decimal;
            unit: import("@prisma/client").$Enums.Unit;
            price: Prisma.Decimal;
            location: string;
            county: string;
            imageUrl: string | null;
            description: string | null;
            isAvailable: boolean;
            createdAt: Date;
            updatedAt: Date;
            farmerId: string;
        })[];
        meta: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    findMine(farmerId: string, q: QueryProduceDto): Promise<{
        data: ({
            farmer: {
                id: string;
                fullName: string;
                isVerified: boolean;
            };
        } & {
            id: string;
            cropType: string;
            quantity: Prisma.Decimal;
            unit: import("@prisma/client").$Enums.Unit;
            price: Prisma.Decimal;
            location: string;
            county: string;
            imageUrl: string | null;
            description: string | null;
            isAvailable: boolean;
            createdAt: Date;
            updatedAt: Date;
            farmerId: string;
        })[];
        meta: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    findOne(id: string): Promise<{
        farmer: {
            id: string;
            fullName: string;
            isVerified: boolean;
        };
    } & {
        id: string;
        cropType: string;
        quantity: Prisma.Decimal;
        unit: import("@prisma/client").$Enums.Unit;
        price: Prisma.Decimal;
        location: string;
        county: string;
        imageUrl: string | null;
        description: string | null;
        isAvailable: boolean;
        createdAt: Date;
        updatedAt: Date;
        farmerId: string;
    }>;
    update(id: string, farmerId: string, dto: UpdateProduceDto): Promise<{
        farmer: {
            id: string;
            fullName: string;
            isVerified: boolean;
        };
    } & {
        id: string;
        cropType: string;
        quantity: Prisma.Decimal;
        unit: import("@prisma/client").$Enums.Unit;
        price: Prisma.Decimal;
        location: string;
        county: string;
        imageUrl: string | null;
        description: string | null;
        isAvailable: boolean;
        createdAt: Date;
        updatedAt: Date;
        farmerId: string;
    }>;
    remove(id: string, farmerId: string): Promise<{
        deleted: boolean;
        archived: boolean;
        message: string;
    } | {
        deleted: boolean;
        archived?: undefined;
        message?: undefined;
    }>;
    private assertOwner;
    private buildWhere;
    private paginate;
}
