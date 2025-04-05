export class CreateUserDto {
  id: number;
  email: string;
  name: string;
  password: string;
  isActive: boolean;
  role: string;
  reviews: any[];
  createdAt: Date;
  updatedAt: Date;
}
