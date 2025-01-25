// src/roles/roles.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  NotFoundException,
} from '@nestjs/common';
import { RolesService } from './roles.service';
import { Role } from './entities/role.entity';

@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  async findAll(): Promise<Role[]> {
    return this.rolesService.findAll();
  }

  @Get(':name')
  async findOneByName(@Param('name') name: string): Promise<Role> {
    if (!name) {
      throw new NotFoundException('Name is required');
    }
    return this.rolesService.findOneByName(name);
  }

  @Post()
  async create(@Body() roleData: Partial<Role>): Promise<Role> {
    if (!roleData.name) {
      throw new NotFoundException('Name is required');
    }
    return this.rolesService.create(roleData);
  }
}
