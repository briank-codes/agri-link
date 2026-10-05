export declare const REGISTERABLE_ROLES: readonly ["FARMER", "BUYER", "AGROVET"];
export type RegisterableRole = (typeof REGISTERABLE_ROLES)[number];
export declare class RegisterDto {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
    role: RegisterableRole;
    county?: string;
    location?: string;
    shopName?: string;
    businessName?: string;
}
