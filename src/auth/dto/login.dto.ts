import { IsEmail, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({
    description: 'Email зареєстрованого користувача',
    example: 'organizer@example.com',
  })
  @IsEmail({}, { message: 'Некоректний формат email' })
  @IsNotEmpty({ message: 'Email є обов’язковим' })
  email: string;

  @ApiProperty({
    description: 'Пароль користувача',
    example: 'organizerPassword123',
  })
  @IsNotEmpty({ message: 'Пароль є обов’язковим' })
  password: string;
}
