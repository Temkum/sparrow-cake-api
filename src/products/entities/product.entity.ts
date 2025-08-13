import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  OneToMany,
  Index,
  BeforeInsert,
  BeforeUpdate,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { Review } from '../../reviews/entities/review.entity';
import { Category } from '../../categories/entities/category.entity';
import { Offer } from '../../offers/entities/offer.entity';
@Entity('products')
export class Product {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column()
  name: string;

  @Index({ unique: true })
  @Column({ unique: true })
  slug: string;

  @Column()
  description: string;

  @Index()
  @Column('decimal')
  price: number;

  @Index()
  @Column('int')
  cost_per_unit: number;

  @Column('int')
  discount: number;

  @Column('int')
  quantity: number;

  @Column('text', { array: true, default: () => 'ARRAY[]::text[]' })
  image_urls: string[];

  @Index()
  @Column({ default: true })
  is_active: boolean;

  @Index()
  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_at: Date;

  @Index()
  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  updated_at: Date;

  @Index()
  @Column({ type: 'timestamp', nullable: true })
  available_from: Date | null;

  @Index()
  @Column({ type: 'timestamp', nullable: true })
  available_to: Date | null;

  @ManyToMany(() => Category, (category) => category.products, {
    cascade: true,
  })
  @JoinTable({
    name: 'product_categories',
    joinColumn: { name: 'product_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'category_id', referencedColumnName: 'id' },
  })
  categories: Category[];

  @OneToMany(() => Review, (review) => review.product)
  reviews: Review[];

  @OneToMany(() => Offer, (offer) => offer.product)
  offers: Offer[];

  // Add hooks for timestamps
  @BeforeInsert()
  @BeforeUpdate()
  updateTimestamps() {
    this.updated_at = new Date();
    if (!this.id) {
      this.created_at = new Date();
    }
  }
}
