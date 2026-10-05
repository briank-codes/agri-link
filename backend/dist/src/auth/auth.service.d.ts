import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
export declare class AuthService {
    private prisma;
    private jwt;
    constructor(prisma: PrismaService, jwt: JwtService);
    private signToken;
    register(dto: RegisterDto): Promise<{
        user: {
            id: string;
            email: string;
            phone: string | null;
            fullName: string;
            role: import("@prisma/client").$Enums.Role;
            isVerified: boolean;
            createdAt: Date;
        };
        accessToken: string;
    }>;
    login(dto: LoginDto): Promise<{
        user: {
            id: string;
            email: string;
            phone: string | null;
            fullName: string;
            role: import("@prisma/client").$Enums.Role;
            isVerified: boolean;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
        };
        accessToken: string;
    }>;
    me(userId: string): Promise<{
        id: string;
        email: string;
        phone: string | null;
        fullName: string;
        role: import("@prisma/client").$Enums.Role;
        isVerified: boolean;
        createdAt: Date;
        farmerProfile: {
            id: string;
            county: string;
            location: string | null;
            farmSize: import("@prisma/client/runtime/library").Decimal | null;
            mainCrops: string[];
            userId: string;
        } | null;
        buyerProfile: {
            id: string;
            county: string | null;
            businessName: string | null;
            userId: string;
        } | null;
        agrovetProfile: {
            id: string;
            county: string;
            location: string | null;
            shopName: string;
            licenseNo: string | null;
            userId: string;
        } | null;
    } | null>;
}
