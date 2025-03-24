import { Exclude } from 'class-transformer';
import { Role } from '../../roles/entities/role.entity';
import { Review } from '../../reviews/entities/review.entity';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('users')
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

  @ManyToOne(() => Role, (role) => role.users, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'role' })
  role: string;

  @Column({ default: true })
  is_active: boolean;

  @OneToMany(() => Review, (review) => review.user)
  reviews: Review[]; // A user can have many reviews

  @Column({ nullable: true })
  reset_token: string;

  @Column()
  reset_token_expires: Date;
}
