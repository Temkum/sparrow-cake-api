import { Role } from '../../roles/entities/role.entity';

export class RegisterDto {
  email: string;
  name: string;
  password: string;
  role: Role;
}
