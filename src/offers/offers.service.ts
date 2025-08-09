import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan, LessThan } from 'typeorm';
import { CreateOfferDto } from './dto/create-offer.dto';

@Injectable()
export class OffersService {
  constructor(
    @InjectRepository(CreateOfferDto)
    private offersRepo: Repository<CreateOfferDto>,
  ) {}

  async findAllActive() {
    const now = new Date();
    return this.offersRepo.find({
      where: { is_active: true, end_time: MoreThan(now) },
      relations: ['product'],
    });
  }

  async create(data: CreateOfferDto) {
    return this.offersRepo.save(this.offersRepo.create(data));
  }

  async deactivateExpiredOffers() {
    const now = new Date();
    await this.offersRepo.update(
      { end_time: LessThan(now), is_active: true },
      { is_active: false },
    );
  }
}
