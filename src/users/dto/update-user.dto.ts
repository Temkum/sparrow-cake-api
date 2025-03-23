import { PartialType } from '@nestjs/mapped-types';
import { CreateUserDto } from './create-user.dto';

export class UpdateUserDto extends PartialType(CreateUserDto) {
  id: number;
  name: string;
  email: string;
  password: string;
  role: string;
  is_active: boolean;
  reset_token: string;
  reset_token_expires: Date;
}
