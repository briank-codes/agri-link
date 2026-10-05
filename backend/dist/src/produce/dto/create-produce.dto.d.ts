import { Unit } from '@prisma/client';
export declare class CreateProduceDto {
    cropType: string;
    quantity: number;
    unit?: Unit;
    price: number;
    location: string;
    county: string;
    imageUrl?: string;
    description?: string;
}
