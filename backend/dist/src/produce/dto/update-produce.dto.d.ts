import { CreateProduceDto } from './create-produce.dto';
declare const UpdateProduceDto_base: import("@nestjs/mapped-types", { with: { "resolution-mode": "import" } }).MappedType<Partial<CreateProduceDto>>;
export declare class UpdateProduceDto extends UpdateProduceDto_base {
    isAvailable?: boolean;
}
export {};
