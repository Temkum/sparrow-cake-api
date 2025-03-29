import { Injectable } from '@nestjs/common';
import { Category } from './entities/category.entity';
import { Repository, In } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { CreateCategoryDto } from './dto/create-category.dto';
import { CloudinaryService } from 'src/cloudinary/cloudinary.service';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private categoriesRepository: Repository<Category>,
    private cloudinaryService: CloudinaryService,
  ) {}

  async findAll(
    page: number = 1,
    limit: number = 20,
  ): Promise<{ data: Category[]; total: number }> {
    const [data, total] = await this.categoriesRepository.findAndCount({
      relations: ['products'],
      order: { created_at: 'DESC' }, // Sort by latest creation date
      skip: (page - 1) * limit, // Skip records for pagination
      take: limit, // Limit the number of records returned
    });

    return { data, total };
  }

  findOne(id: number): Promise<Category> {
    return this.categoriesRepository.findOneBy({ id });
  }

  create(category: CreateCategoryDto): Promise<Category> {
    const newCategory = this.categoriesRepository.create(category);
    return this.categoriesRepository.save(newCategory);
  }

  async update(id: number, category: Partial<Category>): Promise<Category> {
    await this.categoriesRepository.update(id, category);
    return this.categoriesRepository.findOneBy({ id });
  }

  async remove(id: number): Promise<void> {
    const category = await this.categoriesRepository.findOneBy({ id });

    if (!category) {
      throw new Error(`Category with id ${id} not found.`);
    }

    // Delete the image if it exists
    if (category.imageUrl) {
      try {
        await this.deleteCloudinaryImage(category.imageUrl);
      } catch (error) {
        console.error(
          `Failed to delete image for category ${id}:`,
          error.message || error,
        );
      }
    }

    await this.categoriesRepository.delete(id);
  }

  async removeMany(ids: number[]): Promise<void> {
    console.log('Removing categories with IDs:', ids);

    // This was incorrect - findAndCount returns [entities, count]
    // const categories = await this.categoriesRepository.findAndCount({
    //   where: { id: In(ids) },
    // });

    // Correct way to get just the categories
    const categories = await this.categoriesRepository.find({
      where: { id: In(ids) },
    });

    for (const category of categories) {
      if (category.imageUrl) {
        try {
          await this.deleteCloudinaryImage(category.imageUrl);
        } catch (error) {
          console.error(
            `Failed to delete image for category ${category.id}:`,
            error.message || error,
          );
        }
      }
    }

    await this.categoriesRepository.delete(ids);
  }

  // Helper method to extract and delete Cloudinary images
  private async deleteCloudinaryImage(imageUrl: string): Promise<void> {
    try {
      // Extract public_id from Cloudinary URL
      const publicId = this.cloudinaryService.extractPublicIdFromUrl(imageUrl);

      if (publicId) {
        await this.cloudinaryService.deleteImage(publicId);
        console.log(`Successfully deleted image with publicId: ${publicId}`);
      } else {
        console.warn(`Could not extract public_id from URL: ${imageUrl}`);
      }
    } catch (error) {
      console.error('Error deleting Cloudinary image:', error);
      throw error;
    }
  }
}
