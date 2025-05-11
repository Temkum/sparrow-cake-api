import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { Customer } from './entities/customer.entity';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiConsumes,
} from '@nestjs/swagger';
import { CustomerFilterDto } from './dto/customer-filter.dto';
import {
  PaginatedCustomersResponse,
  CustomerStats,
} from './dto/customer-response.dto';
import { RolesGuard } from 'src/roles/roles.guard';
import { RolesDecorator } from 'src/roles/roles.decorator';
import { Roles } from 'src/auth/constants';

@ApiTags('customers')
@Controller('customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Post()
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Create a new customer' })
  @ApiResponse({ status: 201, description: 'Customer created successfully' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('image'))
  create(
    @Body() createCustomerDto: CreateCustomerDto,
    @UploadedFile() image?: Express.Multer.File,
  ): Promise<Customer> {
    return this.customersService.createWithImage(createCustomerDto, image);
  }

  @Get()
  @ApiOperation({ summary: 'Get all customers with pagination and filtering' })
  @ApiResponse({ status: 200, description: 'Return filtered customers' })
  async findAll(
    @Query() filter: CustomerFilterDto,
  ): Promise<PaginatedCustomersResponse> {
    return this.customersService.findAllWithPagination(filter);
  }

  @Get(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Get a customer by id' })
  @ApiResponse({ status: 200, description: 'Return the customer' })
  @ApiResponse({ status: 404, description: 'Customer not found' })
  findOne(@Param('id') id: string): Promise<Customer> {
    return this.customersService.findOne(+id);
  }

  @Get('stats')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Get customer statistics' })
  @ApiResponse({ status: 200, description: 'Return customer statistics' })
  async getStats(): Promise<CustomerStats> {
    return this.customersService.getStats();
  }

  @Patch(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Update a customer' })
  @ApiResponse({ status: 200, description: 'Customer updated successfully' })
  @ApiResponse({ status: 404, description: 'Customer not found' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('image'))
  update(
    @Param('id') id: string,
    @Body() updateCustomerDto: UpdateCustomerDto,
    @UploadedFile() image?: Express.Multer.File,
  ): Promise<Customer> {
    return this.customersService.updateWithImage(+id, updateCustomerDto, image);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Soft delete a customer' })
  @ApiResponse({
    status: 200,
    description: 'Customer soft deleted successfully',
  })
  @ApiResponse({ status: 404, description: 'Customer not found' })
  remove(@Param('id') id: string): Promise<void> {
    return this.customersService.remove(+id);
  }

  @Delete()
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Soft delete multiple customers' })
  @ApiResponse({
    status: 200,
    description: 'Customers soft deleted successfully',
  })
  @ApiResponse({ status: 404, description: 'One or more customers not found' })
  removeMany(@Body('ids') ids: number[]): Promise<void> {
    return this.customersService.removeMany(ids);
  }

  @Delete(':id/hard')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @RolesDecorator(Roles.ADMIN)
  @ApiOperation({ summary: 'Hard delete a customer (Admin only)' })
  @ApiResponse({ status: 200, description: 'Customer permanently deleted' })
  @ApiResponse({ status: 404, description: 'Customer not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin only' })
  hardDelete(@Param('id') id: string): Promise<void> {
    return this.customersService.hardDelete(+id);
  }

  @Delete('hard')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @RolesDecorator(Roles.ADMIN)
  @ApiOperation({ summary: 'Hard delete multiple customers (Admin only)' })
  @ApiResponse({ status: 200, description: 'Customers permanently deleted' })
  @ApiResponse({ status: 404, description: 'One or more customers not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin only' })
  hardDeleteMany(@Body('ids') ids: number[]): Promise<void> {
    return this.customersService.hardDeleteMany(ids);
  }
}
