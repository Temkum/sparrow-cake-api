import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { CreateOfferDto } from './dto/create-offer.dto';
import { UpdateOfferDto } from './dto/update-offer.dto';
import { Offer } from './entities/offer.entity';

@Injectable()
export class OffersService {
  constructor(
    @InjectRepository(Offer)
    private offersRepo: Repository<Offer>,
  ) {}

  async findAllActive() {
    const now = new Date();
    return this.offersRepo.find({
      where: { is_active: true, end_time: MoreThan(now) },
      relations: ['product'],
    });
  }

  async findAll() {
    return this.offersRepo.find({
      where: { is_active: true, end_time: MoreThan(new Date()) },
      relations: ['product'],
    });
  }

  async create(createOfferDto: CreateOfferDto): Promise<Offer> {
    const offer = this.offersRepo.create({
      ...createOfferDto,
      discount_type: createOfferDto.discount_type as any, // Temporary cast to handle enum
      start_time: new Date(createOfferDto.start_time as string),
      end_time: new Date(createOfferDto.end_time as string),
    });
    return this.offersRepo.save(offer);
  }

  async update(id: number, updateOfferDto: UpdateOfferDto): Promise<Offer> {
    const updateData: any = { ...updateOfferDto };

    // Handle date conversion if present
    if (updateData.start_time) {
      updateData.start_time = new Date(updateData.start_time as string);
    }
    if (updateData.end_time) {
      updateData.end_time = new Date(updateData.end_time as string);
    }

    const offer = await this.offersRepo.preload({
      id,
      ...updateData,
    });

    if (!offer) {
      throw new NotFoundException(`Offer with ID ${id} not found`);
    }

    return this.offersRepo.save(offer);
  }

  async deactivateExpiredOffers(id: number): Promise<boolean> {
    const result = await this.offersRepo.update(id, { is_active: false });
    return result.affected > 0;
  }
}
