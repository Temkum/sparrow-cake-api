import { SelectQueryBuilder } from 'typeorm';
import { Order } from '../entities/order.entity';
import { PaginateOrderDto } from '../dto/paginate-order.dto';

export class OrderSearchBuilder {
  static build(
    queryBuilder: SelectQueryBuilder<Order>,
    query: PaginateOrderDto,
  ): SelectQueryBuilder<Order> {
    const { search, status, startDate, endDate } = query;

    queryBuilder.where('order.is_deleted = :isDeleted', { isDeleted: false });

    if (search) {
      queryBuilder.andWhere(
        '(order.order_number ILIKE :search OR customer.name ILIKE :search OR customer.email ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (status) {
      queryBuilder.andWhere('order.status = :status', { status });
    }

    if (startDate && endDate) {
      queryBuilder.andWhere(
        'order.created_at BETWEEN :startDate AND :endDate',
        {
          startDate,
          endDate,
        },
      );
    }

    return queryBuilder;
  }

  static addSorting(
    queryBuilder: SelectQueryBuilder<Order>,
    query: PaginateOrderDto,
  ): SelectQueryBuilder<Order> {
    const { sortBy, sortOrder } = query;

    if (sortBy) {
      // Map frontend sort fields to actual database columns
      const sortMapping: Record<string, string> = {
        createdAt: 'order.created_at',
        orderNumber: 'order.order_number',
        status: 'order.status',
        customerName: 'customer.name',
        // Add more mappings as needed
      };

      const sortColumn = sortMapping[sortBy] || 'order.created_at';
      queryBuilder.orderBy(sortColumn, sortOrder || 'DESC');
    } else {
      queryBuilder.orderBy('order.created_at', 'DESC');
    }

    return queryBuilder;
  }
}
