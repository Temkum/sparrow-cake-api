import { Role } from 'src/roles/entities/role.entity';

export class RegisterDto {
  email: string;
  name: string;
  password: string;
  role: Role;
}
