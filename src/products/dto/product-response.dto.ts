import { Product } from '../entities/product.entity';

export interface PaginatedProductsResponse {
  items: Product[];
  totalCount: number;
  currentPage: number;
  pageSize: number;
  totalPages: number;
}
