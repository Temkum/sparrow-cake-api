import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan, In } from 'typeorm';
import { Customer } from './entities/customer.entity';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { CustomerFilterDto } from './dto/customer-filter.dto';
import {
  PaginatedCustomersResponse,
  CustomerStats,
} from './dto/customer-response.dto';
import { CloudinaryService } from '../cloudinary/cloudinary.service';

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
    private cloudinaryService: CloudinaryService,
  ) {}

  async create(createCustomerDto: CreateCustomerDto): Promise<Customer> {
    const customer = this.customersRepository.create(createCustomerDto);
    return this.customersRepository.save(customer);
  }

  async createWithImage(
    createCustomerDto: CreateCustomerDto,
    image?: Express.Multer.File,
  ): Promise<Customer> {
    if (image) {
      // Upload image to Cloudinary and get the URL
      const imageUrl = await this.cloudinaryService.uploadImage(image);
      createCustomerDto.image_url = imageUrl;
    }

    const customer = this.customersRepository.create(createCustomerDto);
    return this.customersRepository.save(customer);
  }

  async findAll(): Promise<Customer[]> {
    // Using try-catch to handle potential errors with relations
    try {
      return this.customersRepository.find();
    } catch (error) {
      console.error('Error fetching customers with reviews:', error);
      // Fallback to fetching without relations
      return this.customersRepository.find({ relations: [] });
    }
  }

  async findOne(id: number): Promise<Customer> {
    try {
      const customer = await this.customersRepository.findOne({
        where: { id },
        relations: ['reviews'],
      });

      if (!customer) {
        throw new NotFoundException(`Customer with ID ${id} not found`);
      }

      return customer;
    } catch (error) {
      console.error(`Error fetching customer with ID ${id}:`, error);
      // Try to fetch without relations
      const customer = await this.customersRepository.findOne({
        where: { id },
        relations: [],
      });

      if (!customer) {
        throw new NotFoundException(`Customer with ID ${id} not found`);
      }

      return customer;
    }
  }

  async update(
    id: number,
    updateCustomerDto: UpdateCustomerDto,
  ): Promise<Customer> {
    const customer = await this.findOne(id);
    const updatedCustomer = Object.assign(customer, updateCustomerDto);
    return this.customersRepository.save(updatedCustomer);
  }

  async updateWithImage(
    id: number,
    updateCustomerDto: UpdateCustomerDto,
    image?: Express.Multer.File,
  ): Promise<Customer> {
    const customer = await this.findOne(id);

    // Handle image removal
    if (
      updateCustomerDto.isImageDeleted === 'true' ||
      updateCustomerDto.isImageDeleted === true
    ) {
      if (customer.image_url) {
        await this.deleteCloudinaryImage(customer.image_url);
      }
      updateCustomerDto.image_url = null;
    } else if (image) {
      // Handle new image upload
      if (customer.image_url) {
        await this.deleteCloudinaryImage(customer.image_url);
      }
      const imageUrl = await this.cloudinaryService.uploadImage(image);
      updateCustomerDto.image_url = imageUrl;
    }

    // Handle empty email values to avoid unique constraint violations
    if (updateCustomerDto.email === '') {
      updateCustomerDto.email = null;
    }

    const updatedCustomer = Object.assign(customer, updateCustomerDto);
    return this.customersRepository.save(updatedCustomer);
  }

  async remove(id: number): Promise<void> {
    const customer = await this.findOne(id);
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }
    // Check if the customer is already soft deleted
    if (customer.is_deleted) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }
    // Soft delete by setting is_deleted to true and updating deleted_at
    customer.is_deleted = true;
    customer.deleted_at = new Date();
    await this.customersRepository.save(customer);
  }

  async removeMany(ids: number[]): Promise<void> {
    const customers = await this.customersRepository.findBy({ id: In(ids) });
    if (customers.length !== ids.length) {
      throw new NotFoundException('One or more customers not found');
    }

    const updates = customers.map((customer) => {
      if (customer.is_deleted) {
        throw new NotFoundException(
          `Customer with ID ${customer.id} already soft deleted`,
        );
      }
      customer.is_deleted = true;
      customer.deleted_at = new Date();
      return customer;
    });

    await this.customersRepository.save(updates);
  }

  async hardDelete(id: number): Promise<void> {
    const customer = await this.findOne(id);
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }

    // Delete the customer's image if it exists
    if (customer.image_url) {
      try {
        await this.deleteCloudinaryImage(customer.image_url);
      } catch (error) {
        console.error(
          `Failed to delete image for customer ${id}:`,
          error.message || error,
        );
      }
    }

    // Hard delete by removing the record entirely
    await this.customersRepository.delete(id);
  }

  async hardDeleteMany(ids: number[]): Promise<void> {
    const customers = await this.customersRepository.find({
      where: { id: In(ids) },
    });

    if (customers.length !== ids.length) {
      throw new NotFoundException('One or more customers not found');
    }

    // Delete each customer's image if it exists
    for (const customer of customers) {
      if (customer.image_url) {
        try {
          await this.deleteCloudinaryImage(customer.image_url);
        } catch (error) {
          console.error(
            `Failed to delete image for customer ${customer.id}:`,
            error.message || error,
          );
        }
      }
    }

    await this.customersRepository.delete(ids);
  }

  async findAllWithPagination(
    filter: CustomerFilterDto,
  ): Promise<PaginatedCustomersResponse> {
    const {
      page = 1,
      limit = 20,
      searchTerm,
      sortBy = 'created_at',
      sortDirection = 'DESC',
    } = filter;

    try {
      const query = this.customersRepository.createQueryBuilder('customer');

      // Only join reviews if they exist
      // query.leftJoinAndSelect('customer.reviews', 'reviews');

      if (searchTerm) {
        const search = `%${searchTerm}%`;
        query
          .where('customer.name ILIKE :search', { search })
          .orWhere('customer.email ILIKE :search', { search })
          .orWhere('customer.phone ILIKE :search', { search });
      }

      const total = await query.getCount();

      const items = await query
        .orderBy(
          `customer.${sortBy}`,
          sortDirection.toUpperCase() as 'ASC' | 'DESC',
        )
        .skip((page - 1) * limit)
        .take(limit)
        .getMany();

      return {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } catch (error) {
      console.error('Error fetching paginated customers:', error);

      // Fallback approach
      const total = await this.customersRepository.count();
      const items = await this.customersRepository.find({
        skip: (page - 1) * limit,
        take: limit,
      });

      return {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }
  }

  async getStats(): Promise<CustomerStats> {
    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [totalCustomers, newCustomersThisMonth] = await Promise.all([
      this.customersRepository.count(),
      this.customersRepository.count({
        where: {
          created_at: MoreThan(firstDayOfMonth),
        },
      }),
    ]);

    return {
      totalCustomers,
      activeCustomers: totalCustomers, // Assuming all customers are active
      newCustomersThisMonth,
    };
  }

  // Helper method to extract and delete Cloudinary images
  private async deleteCloudinaryImage(imageUrl: string): Promise<void> {
    try {
      // Extract public_id from Cloudinary URL
      const publicId = this.cloudinaryService.extractPublicIdFromUrl(imageUrl);

      if (publicId) {
        await this.cloudinaryService.deleteImage(publicId);
      } else {
        console.warn(`Could not extract public_id from URL: ${imageUrl}`);
      }
    } catch (error) {
      console.error('Error deleting Cloudinary image:', error);
      throw error;
    }
  }
}
