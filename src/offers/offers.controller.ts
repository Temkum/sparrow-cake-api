import { PaginatedResponse } from '../common/types/pagination.types';
import { Offer } from './entities/offer.entity';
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
  Query,
  ParseIntPipe,
} from '@nestjs/common';
import { OffersService } from './offers.service';
import { CreateOfferDto } from './dto/create-offer.dto';
import { UpdateOfferDto } from './dto/update-offer.dto';
import { AuthGuard } from '@nestjs/passport';
import { ApiBody, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';

@Controller('offers')
export class OffersController {
  constructor(private readonly offersService: OffersService) {}

  @Get()
  @ApiOperation({ summary: 'Get all offers with pagination' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Paginated list of offers',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'searchTerm', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortDirection', required: false, enum: ['ASC', 'DESC'] })
  @HttpCode(HttpStatus.OK)
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('searchTerm') searchTerm?: string,
    @Query('sortBy') sortBy: string = 'created_at',
    @Query('sortDirection') sortDirection: 'ASC' | 'DESC' = 'DESC',
  ): Promise<PaginatedResponse<Offer>> {
    return this.offersService.findAll({
      page: Number(page),
      limit: Number(limit),
      searchTerm,
      sortBy,
      sortDirection,
    });
  }

  @Get('active')
  @ApiOperation({ summary: 'Get all active offers' })
  @ApiResponse({ status: HttpStatus.OK, description: 'List of active offers' })
  @HttpCode(HttpStatus.OK)
  async findAllActive() {
    return this.offersService.findAllActive();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get offer by ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Offer found' })
  @HttpCode(HttpStatus.OK)
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.offersService.findOne(id);
  }

  @Post()
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Create a new offer' })
  @ApiBody({ type: CreateOfferDto })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Offer created' })
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateOfferDto) {
    console.log('Creating offer with dto:', dto);
    return this.offersService.create(dto);
  }

  @Put(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Update an offer' })
  @ApiBody({ type: UpdateOfferDto })
  @ApiResponse({ status: HttpStatus.OK, description: 'Offer updated' })
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOfferDto,
  ) {
    console.log('Updating offer with dto:', dto);
    return this.offersService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Delete an offer' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Offer deleted' })
  @HttpCode(HttpStatus.OK)
  async delete(@Param('id', ParseIntPipe) id: number) {
    return this.offersService.delete(id);
  }

  @Put(':id/deactivate')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Deactivate an offer' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Offer deactivated' })
  @HttpCode(HttpStatus.OK)
  async deactivate(@Param('id', ParseIntPipe) id: number) {
    return this.offersService.deactivateExpiredOffers(id);
  }
}
