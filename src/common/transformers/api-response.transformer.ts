import { ClassConstructor, plainToInstance } from 'class-transformer';

export class ApiResponseTransformer {
  static transform<T>(data: any, dto: ClassConstructor<T>): T {
    return plainToInstance(dto, data, {
      excludeExtraneousValues: true,
      enableImplicitConversion: true,
    });
  }

  static transformMany<T>(data: any[], dto: ClassConstructor<T>): T[] {
    return data.map((item) => this.transform(item, dto));
  }

  static async paginate<T>(
    data: any[],
    dto: ClassConstructor<T>,
    page: number,
    limit: number,
    total: number,
  ) {
    const items = this.transformMany(data, dto);
    const totalPages = Math.ceil(total / limit);

    return {
      data: items,
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }
}
