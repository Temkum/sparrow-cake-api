import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    console.log('Cakes by sparrow');
    return 'Finally. This is a project for Cakes by Sparrow!';
  }
}
