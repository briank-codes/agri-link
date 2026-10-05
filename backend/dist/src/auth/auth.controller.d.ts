import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import type { AuthUser } from './decorators/current-user.decorator';
export declare class AuthController {
    private auth;
    constructor(auth: AuthService);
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
    me(user: AuthUser): Promise<{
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
