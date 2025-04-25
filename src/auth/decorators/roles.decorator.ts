import { SetMetadata } from '@nestjs/common';
import { Roles as RolesEnum } from '../constants';

export const ROLES_KEY = 'roles';

export function Roles(...roles: RolesEnum[]) {
  return SetMetadata(ROLES_KEY, roles);
}
