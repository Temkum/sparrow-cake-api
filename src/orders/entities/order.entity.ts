import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
} from 'typeorm';
import { Customer } from '../../customers/entities/customer.entity';

export enum OrderStatus {
  NEW = 'New',
  PROCESSING = 'Processing',
  SHIPPED = 'Shipped',
  DELIVERED = 'Delivered',
}

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  orderNumber: string;

  @Column({
    type: 'enum',
    enum: OrderStatus,
    default: OrderStatus.NEW,
  })
  status: OrderStatus;

  @ManyToOne(() => Customer, { eager: true })
  customer: Customer;

  @Column()
  currency: string;

  @Column()
  country: string;

  @Column()
  address: string;

  @Column()
  city: string;

  @Column()
  state: string;

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @Column('jsonb')
  items: Array<{
    product: string;
    quantity: number;
    unitPrice: number;
  }>;

  @Column('decimal', { precision: 10, scale: 2 })
  shippingCost: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
