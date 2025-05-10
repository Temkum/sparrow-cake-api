import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Product } from '../../products/entities/product.entity';
import { Customer } from '../../customers/entities/customer.entity';
import { Exclude } from 'class-transformer';

@Entity('reviews')
export class Review {
  @PrimaryGeneratedColumn()
  id: number;

  @Column('int')
  rating: number; // Rating out of 5

  @Column('text')
  comment: string;

  @Column({ default: true })
  display: boolean; // Indicates if the review should be displayed

  @Column({ default: false })
  is_reported: boolean; // Indicates if the review has been reported

  @Column({ default: false })
  is_approved: boolean; // Indicates if the review has been approved by an admin

  @Column({ default: false })
  is_rejected: boolean; // Indicates if the review has been rejected by an admin

  @Column({ default: false })
  is_edited: boolean; // Indicates if the review has been edited by the user

  @Column({ default: false })
  is_deleted: boolean; // Indicates if the review has been deleted by the user

  @ManyToOne(() => User, (user) => user.reviews, { eager: true })
  @JoinColumn({ name: 'user_id' })
  user: User; // The user who submitted the review

  @ManyToOne(() => Product, (product) => product.reviews, { eager: true })
  @JoinColumn({ name: 'product_id' })
  product: Product; // The product being reviewed

  @ManyToOne(() => Customer, (customer) => customer.reviews, { eager: false })
  @JoinColumn({ name: 'customer_id' })
  @Exclude({ toPlainOnly: true }) // Prevent circular references in JSON
  customer: Customer; // The customer who submitted the review

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_at: Date;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  updated_at: Date;
  // Soft delete fields
  @Column({ type: 'timestamp', nullable: true })
  deleted_at: Date; // Nullable to allow for soft deletes
}
