import { Product } from '../../products/entities/product.entity';

export class CreateCategoryDto {
  id: number;
  name: string;
  description?: string;
  imageUrl?: string;
  slug: string;
  products?: Product[];
  isActive?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
