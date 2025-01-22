import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Finally. This is a project for Cakes by Sparrow!';
  }

  constructor() {}
}
