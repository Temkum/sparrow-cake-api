import { Injectable } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'stream';

@Injectable()
export class CloudinaryService {
  // Helper function to generate a friendly public_id
  private generateFriendlyPublicId(file: Express.Multer.File): string {
    if (!file || !file.originalname) {
      throw new Error('File name is missing');
    }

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
    console.log('img', file);
    const publicId = file && this.generateFriendlyPublicId(file);

    if (!publicId) {
      throw new Error('Invalid file name');
    }

    // Check if the file is a valid image
    if (!file || !file.buffer || !file.mimetype.startsWith('image/')) {
      throw new Error('Invalid image file');
    }

    const result = await cloudinary.uploader.upload(
      `data:${file.mimetype};base64,${file.buffer.toString('base64')}`,
      {
        folder: 'cakes',
        public_id: publicId, // Set custom public_id
        transformation: [{ quality: 'auto' }],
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
          transformation: [{ quality: 'auto' }],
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
    console.log('Deleting image with publicId:', publicId);

    // Check if the publicId already includes the folder prefix
    const fullPublicId = publicId.includes('cakes/')
      ? publicId
      : `cakes/${publicId}`;

    try {
      const result = await cloudinary.uploader.destroy(fullPublicId);
      if (result.result !== 'ok') {
        if (result.result === 'not found') {
          console.log(`Image with publicId: ${fullPublicId} not found.`);
          // You might want to try without the folder as a fallback
          if (publicId.includes('cakes/')) {
            const withoutFolder = publicId.replace('cakes/', '');
            console.log(
              `Trying to delete without folder prefix: ${withoutFolder}`,
            );
            return this.deleteImage(withoutFolder);
          }
        } else {
          console.error('Error deleting image:', result);
          throw new Error(
            `Failed to delete image with publicId: ${fullPublicId}. Error: ${result.error?.message}`,
          );
        }
      } else {
        console.info(
          `Image with publicId: ${fullPublicId} deleted successfully.`,
        );
      }
    } catch (error) {
      console.error('Error deleting image:', error);
      throw error;
    }
  }

  // Delete image by URL
  async deleteImageByUrl(url: string): Promise<void> {
    const publicId = this.extractPublicIdFromUrl(url);
    if (!publicId) {
      throw new Error('Invalid Cloudinary URL: could not extract public_id');
    }
    return this.deleteImage(publicId);
  }

  // Extract public_id from Cloudinary URL
  extractPublicIdFromUrl(url: string): string {
    try {
      // Example: https://res.cloudinary.com/cloud-name/image/upload/v1648293752/cakes/chocolate-cake-1648293752.jpg
      const urlParts = url.split('/');

      // Find the index of 'upload' in the URL
      const uploadIndex = urlParts.findIndex((part) => part === 'upload');
      if (uploadIndex === -1) return '';

      // Get all parts after the version segment (which follows 'upload')
      // Then join them and remove the file extension
      const publicIdWithExt = urlParts.slice(uploadIndex + 2).join('/');
      return publicIdWithExt.substring(0, publicIdWithExt.lastIndexOf('.'));
    } catch (error) {
      console.error('Error extracting public_id from URL:', error);
      return '';
    }
  }

  getPublicIdFromUrl(url: string): string | null {
    try {
      const urlParts = url.split('/');
      const filename = urlParts[urlParts.length - 1];
      return filename.split('.')[0]; // Remove file extension
    } catch (error) {
      console.error('Error extracting public ID:', error);
      return null;
    }
  }

  async deleteImage0(publicId: string): Promise<void> {
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (error) {
      console.error('Error deleting image from Cloudinary:', error);
      // You might want to handle this error differently
    }
  }
}
