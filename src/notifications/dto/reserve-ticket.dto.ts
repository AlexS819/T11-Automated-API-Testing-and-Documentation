import { IsEmail, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class ReserveTicketDto {
  @ApiPropertyOptional({
    description:
      'Email, на який надіслати квитанцію. Якщо не вказано, використовується email поточного користувача',
    example: 'client@example.com',
  })
  @IsOptional()
  @IsEmail({}, { message: 'Некоректний формат email отримувача' })
  customerEmail?: string;
}
