import { ProduceService } from './produce.service';
import { CreateProduceDto } from './dto/create-produce.dto';
import { UpdateProduceDto } from './dto/update-produce.dto';
import { QueryProduceDto } from './dto/query-produce.dto';
import type { AuthUser } from '../auth/decorators/current-user.decorator';
export declare class ProduceController {
    private produce;
    constructor(produce: ProduceService);
    create(user: AuthUser, dto: CreateProduceDto): import("@prisma/client").Prisma.Prisma__ProduceClient<{
        farmer: {
            id: string;
            fullName: string;
            isVerified: boolean;
        };
    } & {
        id: string;
        cropType: string;
        quantity: import("@prisma/client/runtime/library").Decimal;
        unit: import("@prisma/client").$Enums.Unit;
        price: import("@prisma/client/runtime/library").Decimal;
        location: string;
        county: string;
        imageUrl: string | null;
        description: string | null;
        isAvailable: boolean;
        createdAt: Date;
        updatedAt: Date;
        farmerId: string;
    }, never, import("@prisma/client/runtime/library").DefaultArgs, import("@prisma/client").Prisma.PrismaClientOptions>;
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
            quantity: import("@prisma/client/runtime/library").Decimal;
            unit: import("@prisma/client").$Enums.Unit;
            price: import("@prisma/client/runtime/library").Decimal;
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
    findMine(user: AuthUser, q: QueryProduceDto): Promise<{
        data: ({
            farmer: {
                id: string;
                fullName: string;
                isVerified: boolean;
            };
        } & {
            id: string;
            cropType: string;
            quantity: import("@prisma/client/runtime/library").Decimal;
            unit: import("@prisma/client").$Enums.Unit;
            price: import("@prisma/client/runtime/library").Decimal;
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
        quantity: import("@prisma/client/runtime/library").Decimal;
        unit: import("@prisma/client").$Enums.Unit;
        price: import("@prisma/client/runtime/library").Decimal;
        location: string;
        county: string;
        imageUrl: string | null;
        description: string | null;
        isAvailable: boolean;
        createdAt: Date;
        updatedAt: Date;
        farmerId: string;
    }>;
    update(id: string, user: AuthUser, dto: UpdateProduceDto): Promise<{
        farmer: {
            id: string;
            fullName: string;
            isVerified: boolean;
        };
    } & {
        id: string;
        cropType: string;
        quantity: import("@prisma/client/runtime/library").Decimal;
        unit: import("@prisma/client").$Enums.Unit;
        price: import("@prisma/client/runtime/library").Decimal;
        location: string;
        county: string;
        imageUrl: string | null;
        description: string | null;
        isAvailable: boolean;
        createdAt: Date;
        updatedAt: Date;
        farmerId: string;
    }>;
    remove(id: string, user: AuthUser): Promise<{
        deleted: boolean;
        archived: boolean;
        message: string;
    } | {
        deleted: boolean;
        archived?: undefined;
        message?: undefined;
    }>;
}
