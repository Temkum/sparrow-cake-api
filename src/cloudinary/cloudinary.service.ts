import { Injectable } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'stream';

@Injectable()
export class CloudinaryService {
  // Helper function to generate a friendly public_id
  private generateFriendlyPublicId(file: Express.Multer.File): string {
    const originalName = file.originalname.split('.')[0]; // Remove file extension
    const friendlyName = originalName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-') // Replace non-alphanumeric characters with hyphens
      .replace(/-+/g, '-') // Replace multiple hyphens with one
      .replace(/^-|-$/g, ''); // Remove leading/trailing hyphens

    return `${friendlyName}-${Date.now()}`; // Append timestamp for uniqueness
  }

  // Upload image with friendly name
  async uploadImage(file: Express.Multer.File): Promise<string> {
    const publicId = this.generateFriendlyPublicId(file);

    const result = await cloudinary.uploader.upload(
      `data:${file.mimetype};base64,${file.buffer.toString('base64')}`,
      {
        folder: 'cakes',
        public_id: publicId, // Set custom public_id
        transformation: [
          { width: 800, height: 600, crop: 'fill' },
          { quality: 'auto' },
        ],
      },
    );
    return result.secure_url;
  }

  // Upload image with friendly name using streams
  async imageUpload(file: Express.Multer.File): Promise<string> {
    const publicId = this.generateFriendlyPublicId(file);

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'cakes',
          public_id: publicId, // Set custom public_id
          transformation: [
            { width: 800, height: 600, crop: 'fill' },
            { quality: 'auto' },
          ],
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result.secure_url);
        },
      );

      // Pipe the file buffer to Cloudinary
      const readableStream = new Readable();
      readableStream.push(file.buffer);
      readableStream.push(null);
      readableStream.pipe(uploadStream);
    });
  }

  // Delete image by public_id
  async deleteImage(publicId: string): Promise<void> {
    await cloudinary.uploader.destroy(publicId);
  }
}
