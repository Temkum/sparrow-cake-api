import { Exclude } from 'class-transformer';
import { Review } from 'src/reviews/entities/review.entity';
import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ unique: true })
  email: string;

  @Column()
  @Exclude()
  password: string;

  @Column({ default: 'usr' })
  role: string; // 'admin' or 'user'

  @OneToMany(() => Review, (review) => review.user)
  reviews: Review[]; // A user can have many reviews
}
