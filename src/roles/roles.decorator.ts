import { SetMetadata } from '@nestjs/common';
import { Roles } from 'src/auth/constants';

export const RolesDecorator = (...roles: Roles[]) =>
  SetMetadata('roles', roles);
