export declare class QueryProduceDto {
    page?: number;
    limit?: number;
    search?: string;
    crop?: string;
    county?: string;
    minPrice?: number;
    maxPrice?: number;
    sort?: 'newest' | 'price_asc' | 'price_desc';
}
