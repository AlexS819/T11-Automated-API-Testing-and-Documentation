import { IsEmail, IsNotEmpty, MinLength, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '../../users/enums/role.enum';

export class RegisterDto {
  @ApiProperty({
    description: 'Email нового користувача',
    example: 'organizer@example.com',
  })
  @IsEmail({}, { message: 'Некоректний формат email' })
  @IsNotEmpty({ message: 'Email є обов’язковим' })
  email: string;

  @ApiProperty({
    description: 'Пароль, мінімум 6 символів',
    example: 'organizerPassword123',
    minLength: 6,
  })
  @IsNotEmpty({ message: 'Пароль є обов’язковим' })
  @MinLength(6, { message: 'Пароль повинен містити щонайменше 6 символів' })
  password: string;

  @ApiPropertyOptional({
    description: 'Роль користувача; без значення буде GUEST',
    enum: Role,
    example: Role.ORGANIZER,
  })
  @IsOptional()
  @IsEnum(Role, { message: 'Некоректна роль' })
  role?: Role;
}
