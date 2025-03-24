export class CreateUserDto {
  id: number;
  email: string;
  name: string;
  password: string;
  is_active: boolean;
  role: string;
  reviews: any[];
  createdAt: Date;
  updatedAt: Date;
}
