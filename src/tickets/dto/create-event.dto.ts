import { IsString, IsNotEmpty, IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateEventDto {
  @ApiProperty({
    description: 'Назва події',
    example: 'Atlas Weekend 2026',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    description: 'Місце проведення',
    example: 'ВДНГ, Київ',
  })
  @IsString()
  @IsNotEmpty()
  location: string;

  @ApiProperty({
    description: 'Дата й час початку у форматі ISO 8601',
    example: '2026-07-15T18:00:00.000Z',
  })
  @IsDateString()
  eventDate: string;
}
