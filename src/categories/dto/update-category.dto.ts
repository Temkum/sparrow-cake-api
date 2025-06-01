import { PartialType } from '@nestjs/mapped-types';
import { CreateCategoryDto } from './create-category.dto';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {
  @ApiProperty({
    description: 'Flag to indicate if the image should be deleted',
    required: false,
    type: Boolean,
  })
  isImageDeleted?: boolean | string;
}
