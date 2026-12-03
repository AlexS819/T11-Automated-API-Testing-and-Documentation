import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { Role } from '../users/enums/role.enum';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: Record<string, jest.Mock>;
  let jwtService: { signAsync: jest.Mock; verifyAsync: jest.Mock };
  let res: { cookie: jest.Mock; clearCookie: jest.Mock };

  const password = 'organizerPassword123';
  let user: any;

  beforeEach(async () => {
    user = {
      id: 'user-uuid',
      email: 'organizer@example.com',
      passwordHash: await bcrypt.hash(password, 4),
      role: Role.ORGANIZER,
      hashedRefreshToken: null,
    };

    usersService = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      updateRefreshToken: jest.fn(),
    };
    jwtService = {
      signAsync: jest.fn(),
      verifyAsync: jest.fn(),
    };
    res = { cookie: jest.fn(), clearCookie: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('не реєструє користувача з наявним email', async () => {
    usersService.findByEmail.mockResolvedValue(user);

    await expect(
      service.register({ email: user.email, password }),
    ).rejects.toThrow(ConflictException);
  });

  it('реєструє користувача та не повертає passwordHash', async () => {
    usersService.findByEmail.mockResolvedValue(null);
    usersService.create.mockImplementation(async (data) => ({ ...user, ...data }));

    const result = await service.register({ email: user.email, password });

    expect(usersService.create).toHaveBeenCalledWith(
      expect.objectContaining({ email: user.email, role: undefined }),
    );
    expect(result).not.toHaveProperty('passwordHash');
    expect(result.email).toBe(user.email);
  });

  it('не логінить невідомий email', async () => {
    usersService.findByEmail.mockResolvedValue(null);

    await expect(
      service.login({ email: 'nobody@example.com', password }, res as any),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('не логінить із неправильним паролем', async () => {
    usersService.findByEmail.mockResolvedValue(user);

    await expect(
      service.login({ email: user.email, password: 'wrong-password' }, res as any),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('видає accessToken і ставить refresh-cookie після входу', async () => {
    usersService.findByEmail.mockResolvedValue(user);
    jwtService.signAsync
      .mockResolvedValueOnce('access-token')
      .mockResolvedValueOnce('refresh-token');

    const result = await service.login({ email: user.email, password }, res as any);

    expect(result).toEqual({ accessToken: 'access-token' });
    expect(usersService.updateRefreshToken).toHaveBeenCalledWith(
      user.id,
      expect.any(String),
    );
    expect(res.cookie).toHaveBeenCalledWith(
      'refreshToken',
      'refresh-token',
      expect.objectContaining({ httpOnly: true }),
    );
  });

  it('повертає профіль без службових полів', async () => {
    usersService.findById.mockResolvedValue(user);

    const result = await service.getProfile(user.id);

    expect(result).not.toHaveProperty('passwordHash');
    expect(result).not.toHaveProperty('hashedRefreshToken');
  });

  it('не оновлює токени без refresh-cookie', async () => {
    await expect(service.refreshTokens(undefined, res as any)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('очищає refresh-cookie під час виходу', async () => {
    const result = await service.logout(user.id, res as any);

    expect(usersService.updateRefreshToken).toHaveBeenCalledWith(user.id, null);
    expect(res.clearCookie).toHaveBeenCalledWith(
      'refreshToken',
      expect.objectContaining({ path: '/auth' }),
    );
    expect(result.message).toContain('вихід');
  });
});
