import { Test, TestingModule } from '@nestjs/testing';
import { NeonDatabaseService } from './neon-database.service';

describe('NeonDatabaseService', () => {
  let service: NeonDatabaseService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [NeonDatabaseService],
    }).compile();

    service = module.get<NeonDatabaseService>(NeonDatabaseService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
