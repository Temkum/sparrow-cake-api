import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { RolesService } from '../roles/roles.service';
import { User } from '../users/entities/user.entity';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AuthService],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
describe('AuthService', () => {
  let service: AuthService;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let usersRepository: Repository<User>;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let jwtService: JwtService;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let rolesService: RolesService;

  const mockUsersRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockJwtService = {
    sign: jest.fn(),
  };

  const mockRolesService = {
    findOneByName: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getRepositoryToken(User),
          useValue: mockUsersRepository,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: RolesService,
          useValue: mockRolesService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    usersRepository = module.get<Repository<User>>(getRepositoryToken(User));
    jwtService = module.get<JwtService>(JwtService);
    rolesService = module.get<RolesService>(RolesService);
  });

  describe('register', () => {
    const registerDto = {
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
    };

    const mockRole = { name: 'user' };
    const mockUser = {
      id: 1,
      name: 'Test User',
      email: 'test@example.com',
      password: 'hashedPassword',
      isActive: true,
      role: 'user',
    };

    beforeEach(() => {
      mockRolesService.findOneByName.mockResolvedValue(mockRole);
      mockUsersRepository.create.mockReturnValue(mockUser);
      mockUsersRepository.save.mockResolvedValue(mockUser);
      mockJwtService.sign.mockReturnValue('mockedToken');
      jest
        .spyOn(bcrypt, 'hash')
        .mockImplementation(() => Promise.resolve('hashedPassword'));
    });

    it('should create a new user', async () => {
      const result = await service.register(registerDto);

      expect(mockRolesService.findOneByName).toHaveBeenCalledWith('user');
      expect(mockUsersRepository.create).toHaveBeenCalledWith({
        name: registerDto.name,
        email: registerDto.email,
        password: 'hashedPassword',
        isActive: true,
        role: 'user',
      });
      expect(mockUsersRepository.save).toHaveBeenCalledWith(mockUser);
      expect(result).toHaveProperty('token', 'mockedToken');
      expect(result.user).not.toHaveProperty('password');
      expect(result.user).toMatchObject({
        name: registerDto.name,
        email: registerDto.email,
        isActive: true,
        role: 'user',
      });
    });

    it('should hash the password', async () => {
      await service.register(registerDto);
      expect(bcrypt.hash).toHaveBeenCalledWith(registerDto.password, 10);
    });

    it('should generate a JWT token', async () => {
      await service.register(registerDto);
      expect(mockJwtService.sign).toHaveBeenCalledWith({ id: mockUser.id });
    });
  });
});
