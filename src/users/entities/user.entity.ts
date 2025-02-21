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

  @ManyToOne(() => Role, (role) => role.users, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'role_id' })
  role: string;

  @Column({ nullable: true })
  role_id: number;

  @OneToMany(() => Review, (review) => review.user)
  reviews: Review[]; // A user can have many reviews
}
