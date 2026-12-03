import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { UserEntity } from './entities/user.entity';
import { Role } from './enums/role.enum';

describe('UsersService', () => {
  let service: UsersService;
  let repo: any;

  const user = {
    id: 'user-uuid',
    email: 'organizer@example.com',
    passwordHash: 'hash',
    role: Role.ORGANIZER,
    hashedRefreshToken: null,
  };

  beforeEach(async () => {
    repo = {
      create: jest.fn((data) => ({ ...data })),
      save: jest.fn(async (entity) => ({ ...entity, id: user.id })),
      findOne: jest.fn(),
      update: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(UserEntity), useValue: repo },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('створює користувача з роллю за замовчуванням GUEST', async () => {
    const result = await service.create({
      email: 'guest@example.com',
      passwordHash: 'hash',
    });

    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({ role: Role.GUEST }),
    );
    expect(result.email).toBe('guest@example.com');
  });

  it('шукає користувача за email', async () => {
    repo.findOne.mockResolvedValue(user);

    const result = await service.findByEmail('organizer@example.com');

    expect(repo.findOne).toHaveBeenCalledWith({
      where: { email: 'organizer@example.com' },
    });
    expect(result).toBe(user);
  });

  it('оновлює хеш refresh-токена', async () => {
    await service.updateRefreshToken(user.id, 'new-hash');

    expect(repo.update).toHaveBeenCalledWith(user.id, {
      hashedRefreshToken: 'new-hash',
    });
  });
});
