import {
  IsString,
  IsNumber,
  IsBoolean,
  IsOptional,
  Min,
  MaxLength,
  IsUUID,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SeatPlacementDto {
  @ApiProperty({ description: 'Ряд у секторі', example: 'A' })
  @IsString()
  @MaxLength(50)
  row: string;

  @ApiProperty({
    description: 'Вхід / брама, через яку потрапляють на місце',
    example: 'Брама 2',
  })
  @IsString()
  @MaxLength(50)
  entranceGate: string;

  @ApiPropertyOptional({
    description: 'Нотатки про огляд сцени з місця',
    example: 'Зліва від сцени, частково видно екран',
  })
  @IsOptional()
  @IsString()
  viewNotes?: string;

  @ApiPropertyOptional({
    description: 'Чи доступне місце для людини з порушенням опорно-рухового апарату',
    example: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  hasReducedMobilityAccess?: boolean;
}

export class CreateTicketDto {
  @ApiProperty({
    description: 'Назва квитка, яку бачить покупець',
    example: 'VIP-квиток · Atlas Weekend',
  })
  @IsString()
  @MaxLength(150)
  title: string;

  @ApiProperty({
    description: 'Ціна квитка в гривнях',
    example: 2500,
    minimum: 0,
  })
  @IsNumber()
  @Min(0)
  price: number;

  @ApiProperty({
    description: 'Місце проведення події',
    example: 'ВДНГ, павільйон 1',
  })
  @IsString()
  @MaxLength(150)
  venue: string;

  @ApiProperty({ description: 'Номер сектора', example: 1, minimum: 1 })
  @IsNumber()
  sector: number;

  @ApiProperty({ description: 'Номер місця в секторі', example: 10, minimum: 1 })
  @IsNumber()
  seatNumber: number;

  @ApiPropertyOptional({
    description: 'Чи вже продано квиток',
    example: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  isSold?: boolean;

  @ApiPropertyOptional({
    description: 'UUID події, до якої належить квиток',
    example: '3f0c1a52-91d4-4e2b-9c6f-6a1f0c2d7b11',
  })
  @IsOptional()
  @IsUUID()
  eventId?: string;

  @ApiPropertyOptional({
    description: 'Перелік назв переваг; відсутні створюються автоматично',
    example: ['VIP-лаунж', 'Welcome drink'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  benefitNames?: string[];

  @ApiPropertyOptional({
    description: "Деталі посадки (зв'язок 1:1)",
    type: SeatPlacementDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => SeatPlacementDto)
  seatPlacement?: SeatPlacementDto;
}
