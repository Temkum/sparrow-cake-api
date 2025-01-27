export class CreateProductDto {
  name: string;
  description: string;
  price: number;
  imageUrls: string[];
  isActive?: boolean;
  categoryId: number;
}
