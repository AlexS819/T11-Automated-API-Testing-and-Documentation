import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Номер сторінки, починаючи з 1',
    example: 1,
    minimum: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Номер сторінки повинен бути цілим числом' })
  @Min(1, { message: 'Номер сторінки не може бути меншим за 1' })
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Кількість записів на сторінці',
    example: 10,
    minimum: 1,
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Ліміт записів повинен бути цілим числом' })
  @Min(1, { message: 'Ліміт записів не може бути меншим за 1' })
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Пошуковий рядок (зарезервовано для майбутніх фільтрів)',
    example: 'Atlas',
  })
  @IsOptional()
  @IsString({ message: 'Пошуковий рядок має бути рядком' })
  search?: string;
}
