import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateTicketDto {
  @ApiPropertyOptional({
    description: 'Нова назва квитка',
    example: 'VIP-квиток · Atlas Weekend (день 2)',
  })
  @IsOptional()
  @IsString({ message: 'Назва події має бути рядком' })
  @IsNotEmpty({ message: 'Назва події не може бути порожньою' })
  title?: string;

  @ApiPropertyOptional({
    description: 'Нова ціна в гривнях, не менше 0',
    example: 2700,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber({}, { message: 'Ціна має бути числовим значенням' })
  @Min(0, { message: 'Ціна квитка не може бути від\'ємною' })
  price?: number;

  @ApiPropertyOptional({
    description: 'Нове місце проведення',
    example: 'ВДНГ, павільйон 2',
  })
  @IsOptional()
  @IsString({ message: 'Місце проведення має бути рядком' })
  @IsNotEmpty({ message: 'Місце проведення не може бути порожнім' })
  venue?: string;

  @ApiPropertyOptional({
    description: 'Новий номер сектора',
    example: 2,
    minimum: 1,
  })
  @IsOptional()
  @IsInt({ message: 'Сектор повинен бути цілим числом' })
  @Min(1, { message: 'Номер сектора повинен бути не менше 1' })
  sector?: number;

  @ApiPropertyOptional({
    description: 'Новий номер місця',
    example: 12,
    minimum: 1,
  })
  @IsOptional()
  @IsInt({ message: 'Номер місця повинен бути цілим числом' })
  @Min(1, { message: 'Номер місця повинен бути не менше 1' })
  seatNumber?: number;

  @ApiPropertyOptional({
    description: 'Позначка, чи продано квиток',
    example: true,
  })
  @IsOptional()
  @IsBoolean({ message: 'Статус продажу повинен бути булевим значенням' })
  isSold?: boolean;
}
