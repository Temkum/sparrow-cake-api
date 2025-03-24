import {
  Body,
  Controller,
  Delete,
  FileTypeValidator,
  HttpException,
  HttpStatus,
  Logger,
  MaxFileSizeValidator,
  ParseFilePipe,
  Post,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { AuthGuard } from '@nestjs/passport';
import { RemoveImageDto } from './dto/remove-image.dto';

@Controller('images')
export class CloudinaryController {
  constructor(private readonly cloudinaryService: CloudinaryService) {}

  @Post('upload')
  @UseGuards(AuthGuard('jwt'))
  @UseInterceptors(FileInterceptor('image'))
  async uploadImage(@UploadedFile() file: Express.Multer.File) {
    try {
      const imageUrl = await this.cloudinaryService.uploadImage(file);
      return { url: imageUrl };
    } catch (error) {
      console.error('Error uploading image:', error);
      throw new Error('Failed to upload image');
    }
  }

  @Post('upload-multiple')
  @UseGuards(AuthGuard('jwt'))
  @UseInterceptors(FilesInterceptor('images', 5))
  async uploadMultipleImages(
    @UploadedFiles(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }),
          new FileTypeValidator({ fileType: /image\/(jpeg|png|jpg)/ }),
        ],
      }),
    )
    files: Express.Multer.File[],
  ) {
    // Upload the image to Cloudinary
    try {
      const urls = await Promise.all(
        files.map((file) => this.cloudinaryService.uploadImage(file)),
      );
      return { urls };
    } catch (error) {
      Logger.error('Error uploading image:', error);
      throw new Error('Failed to upload image');
    }
  }

  // remove image
  @Delete('remove')
  @UseGuards(AuthGuard('jwt'))
  async removeImage(@Body() removeImageDto: RemoveImageDto) {
    const { publicId } = removeImageDto;

    if (!publicId) {
      throw new HttpException('publicId is required', HttpStatus.BAD_REQUEST);
    }

    try {
      await this.cloudinaryService.deleteImage(publicId);
      return { message: 'Image removed successfully' };
    } catch (error) {
      Logger.error('Error removing image:', error);
      throw new HttpException(
        'Failed to remove image',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
