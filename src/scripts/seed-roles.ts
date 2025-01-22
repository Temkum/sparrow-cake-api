import { Injectable, OnModuleInit } from '@nestjs/common';
import { RolesService } from '../roles/roles.service';

@Injectable()
export class SeedRoles implements OnModuleInit {
  constructor(private readonly rolesService: RolesService) {}

  async onModuleInit() {
    const defaultRoles = [
      { name: 'admin', description: 'Administrator with full access' },
      { name: 'editor', description: 'Can create and edit content' },
      { name: 'viewer', description: 'Can view content but cannot edit' },
      { name: 'user', description: 'Basic user with limited access' },
    ];

    for (const roleData of defaultRoles) {
      await this.rolesService.create(roleData);
    }
  }
}
