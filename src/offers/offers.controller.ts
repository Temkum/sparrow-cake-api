import {
  Controller,
  Get,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  Put,
  Param,
  Delete,
} from '@nestjs/common';
import { OffersService } from './offers.service';
import { CreateOfferDto } from './dto/create-offer.dto';
import { UpdateOfferDto } from './dto/update-offer.dto';
import { AuthGuard } from '@nestjs/passport';
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger';

@Controller('offers')
export class OffersController {
  constructor(private readonly offersService: OffersService) {}

  @Get()
  @ApiOperation({ summary: 'Get all offers' })
  @ApiResponse({ status: HttpStatus.OK, description: 'List of offers' })
  @HttpCode(HttpStatus.OK)
  findAll() {
    return this.offersService.findAll();
  }

  @Post()
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Create a new offer' })
  @ApiBody({ type: CreateOfferDto })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Offer created' })
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateOfferDto) {
    console.log('dto', dto);
    return this.offersService.create(dto);
  }

  @Put(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Update an offer' })
  @ApiBody({ type: UpdateOfferDto })
  @ApiResponse({ status: HttpStatus.OK, description: 'Offer updated' })
  @HttpCode(HttpStatus.OK)
  update(@Param('id') id: number, @Body() dto: UpdateOfferDto) {
    return this.offersService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Delete an offer' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Offer deleted' })
  @HttpCode(HttpStatus.OK)
  deactivateOffer(@Param('id') id: number) {
    const offer = this.offersService.deactivateExpiredOffers(id);
    return offer;
  }
}
