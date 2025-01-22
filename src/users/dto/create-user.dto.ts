import { Role } from 'src/roles/entities/role.entity';

export class CreateUserDto {
  id: number;
  email: string;
  name: string;
  password: string;
  role: Role;
}
