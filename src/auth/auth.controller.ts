import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  Res,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Public } from './decorators/public.decorator';
import { CurrentUser } from './decorators/current-user.decorator';

@ApiTags('Автентифікація')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Зареєструвати користувача' })
  @ApiResponse({ status: 201, description: 'Користувача створено (без passwordHash)' })
  @ApiResponse({ status: 400, description: 'Некоректні дані' })
  @ApiResponse({ status: 409, description: 'Користувач із таким email уже існує' })
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('login')
  @ApiOperation({
    summary: 'Вхід і отримання accessToken',
    description:
      'Повертає accessToken у тілі відповіді та встановлює HttpOnly-cookie refreshToken.',
  })
  @ApiResponse({ status: 200, description: 'Успішний вхід, у відповіді accessToken' })
  @ApiResponse({ status: 400, description: 'Некоректні дані' })
  @ApiResponse({ status: 401, description: 'Невірні облікові дані' })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.login(dto, res);
  }

  @Get('me')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Профіль поточного користувача' })
  @ApiResponse({ status: 200, description: 'Дані користувача з токена' })
  @ApiResponse({ status: 401, description: 'Відсутній або недійсний токен' })
  async getProfile(@CurrentUser('id') userId: string) {
    return this.authService.getProfile(userId);
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  @ApiCookieAuth('refreshToken')
  @ApiOperation({ summary: 'Оновити accessToken за refresh-cookie' })
  @ApiResponse({ status: 200, description: 'Новий accessToken' })
  @ApiResponse({ status: 401, description: 'Refresh token відсутній або недійсний' })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = req.cookies?.refreshToken;
    return this.authService.refreshTokens(refreshToken, res);
  }

  @HttpCode(HttpStatus.OK)
  @Post('logout')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Завершити сесію' })
  @ApiResponse({ status: 200, description: 'Refresh token відкликано, cookie очищено' })
  async logout(
    @CurrentUser('id') userId: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.logout(userId, res);
  }
}
