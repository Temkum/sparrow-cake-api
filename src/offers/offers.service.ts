import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { CreateOfferDto } from './dto/create-offer.dto';
import { UpdateOfferDto } from './dto/update-offer.dto';
import { Offer } from './entities/offer.entity';

interface FindAllOptions {
  page: number;
  limit: number;
  searchTerm?: string;
  sortBy?: string;
  sortDirection?: 'ASC' | 'DESC';
}

interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

@Injectable()
export class OffersService {
  constructor(
    @InjectRepository(Offer)
    private offersRepo: Repository<Offer>,
  ) {}

  async findAllActive(): Promise<Offer[]> {
    const now = new Date();
    return this.offersRepo.find({
      where: { is_active: true, end_time: MoreThan(now) },
      relations: ['product'],
    });
  }

  async findAll(options: FindAllOptions): Promise<PaginatedResponse<Offer>> {
    const {
      page,
      limit,
      searchTerm,
      sortBy = 'created_at',
      sortDirection = 'DESC',
    } = options;
    const skip = (page - 1) * limit;

    const queryBuilder = this.offersRepo
      .createQueryBuilder('offer')
      .leftJoinAndSelect('offer.product', 'product');

    // Add search functionality
    if (searchTerm && searchTerm.trim()) {
      queryBuilder.where(
        '(offer.name ILIKE :searchTerm OR product.name ILIKE :searchTerm)',
        { searchTerm: `%${searchTerm.trim()}%` },
      );
    }

    // Add sorting
    const orderColumn =
      sortBy === 'created_at' ? 'offer.created_at' : `offer.${sortBy}`;
    queryBuilder.orderBy(orderColumn, sortDirection);

    // Add pagination
    queryBuilder.skip(skip).take(limit);

    const [items, total] = await queryBuilder.getManyAndCount();

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: number): Promise<Offer> {
    const offer = await this.offersRepo.findOne({
      where: { id },
      relations: ['product'],
    });

    if (!offer) {
      throw new NotFoundException(`Offer with ID ${id} not found`);
    }

    return offer;
  }

  async create(createOfferDto: CreateOfferDto): Promise<Offer> {
    // Convert DTO to entity format
    const offerData = {
      name: createOfferDto.name,
      product_id: createOfferDto.product_id,
      discount_type: createOfferDto.discount_type,
      discount_value: createOfferDto.discount_value,
      start_time: new Date(createOfferDto.start_time),
      end_time: new Date(createOfferDto.end_time),
      is_active: createOfferDto.is_active ?? true,
    };

    const offer = this.offersRepo.create(offerData);
    const savedOffer = await this.offersRepo.save(offer);

    // Return the offer with product relation
    return this.findOne(savedOffer.id);
  }

  async update(id: number, updateOfferDto: UpdateOfferDto): Promise<Offer> {
    const existingOffer = await this.findOne(id);

    if (!existingOffer) {
      throw new NotFoundException(`Offer with ID ${id} not found`);
    }

    const updateData: Partial<Offer> = {};

    // Map DTO fields to entity fields
    if (updateOfferDto.name !== undefined)
      updateData.name = updateOfferDto.name;
    if (updateOfferDto.product_id !== undefined)
      updateData.product_id = updateOfferDto.product_id;
    if (updateOfferDto.discount_type !== undefined)
      updateData.discount_type = updateOfferDto.discount_type;
    if (updateOfferDto.discount_value !== undefined)
      updateData.discount_value = updateOfferDto.discount_value;
    if (updateOfferDto.start_time !== undefined)
      updateData.start_time = new Date(updateOfferDto.start_time);
    if (updateOfferDto.end_time !== undefined)
      updateData.end_time = new Date(updateOfferDto.end_time);
    if (updateOfferDto.is_active !== undefined)
      updateData.is_active = updateOfferDto.is_active;

    await this.offersRepo.update(id, updateData);

    // Return the updated offer with product relation
    return this.findOne(id);
  }

  async delete(id: number): Promise<void> {
    const result = await this.offersRepo.delete(id);

    if (result.affected === 0) {
      throw new NotFoundException(`Offer with ID ${id} not found`);
    }
  }

  async deactivateExpiredOffers(id: number): Promise<boolean> {
    const result = await this.offersRepo.update(id, { is_active: false });
    return result.affected > 0;
  }
}
