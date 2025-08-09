import { Controller, Get, Post, Body } from '@nestjs/common';
import { OffersService } from './offers.service';
import { CreateOfferDto } from './dto/create-offer.dto';

@Controller('offers')
export class OffersController {
  constructor(private readonly offersService: OffersService) {}

  @Get()
  findAll() {
    return this.offersService.findAllActive();
  }

  @Post()
  create(@Body() dto: CreateOfferDto) {
    return this.offersService.create(dto);
  }
}
