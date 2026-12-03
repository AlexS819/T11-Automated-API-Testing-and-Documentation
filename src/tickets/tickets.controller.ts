import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { TicketsService } from './tickets.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { CreateEventDto } from './dto/create-event.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../users/enums/role.enum';
import { RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('Квитки та події')
@Controller('tickets')
@UseGuards(RolesGuard)
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  // Публічний перегляд подій
  @Public()
  @Get('events')
  @ApiOperation({
    summary: 'Список подій разом із квитками',
    description:
      'Публічний каталог подій. Використовується сторінкою client.html для списку кімнат.',
  })
  @ApiResponse({ status: 200, description: 'Масив подій із вкладеними квитками' })
  findAllEvents() {
    return this.ticketsService.findAllEvents();
  }

  // Привілейоване створення подій (ORGANIZER, ADMIN)
  @Roles(Role.ORGANIZER, Role.ADMIN)
  @Post('events')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Створити подію' })
  @ApiResponse({ status: 201, description: 'Подію створено' })
  @ApiResponse({ status: 400, description: 'Некоректні дані події' })
  @ApiResponse({ status: 401, description: 'Відсутній або недійсний токен' })
  @ApiResponse({ status: 403, description: 'Недостатньо прав (потрібен ORGANIZER)' })
  createEvent(@Body() dto: CreateEventDto) {
    return this.ticketsService.createEvent(dto);
  }

  // Привілейоване транзакційне створення квитка
  @Roles(Role.ORGANIZER, Role.ADMIN)
  @Post('transactional')
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Створити квиток у транзакції',
    description:
      'Створює квиток разом із перевагами та посадкою в одній транзакції. Параметр simulateFailure=true емулює збій і відкат.',
  })
  @ApiQuery({
    name: 'simulateFailure',
    required: false,
    enum: ['true', 'false'],
    description: 'Емуляція помилки для перевірки rollback',
  })
  @ApiResponse({ status: 201, description: 'Квиток створено' })
  @ApiResponse({ status: 400, description: 'Помилка валідації або відкат транзакції' })
  @ApiResponse({ status: 404, description: 'Подію не знайдено' })
  createTransactional(
    @Body() dto: CreateTicketDto,
    @Query('simulateFailure') simulateFailure?: string,
  ) {
    const fail = simulateFailure === 'true';
    return this.ticketsService.createTransactional(dto, fail);
  }

  // Публічний пошук із фільтрами
  @Public()
  @Get('search')
  @ApiOperation({
    summary: 'Пошук квитків за перевагою або назвою події',
    description: 'Фільтри необов’язкові, регістр не враховується (ILIKE).',
  })
  @ApiQuery({ name: 'benefit', required: false, example: 'VIP' })
  @ApiQuery({ name: 'eventTitle', required: false, example: 'Atlas' })
  @ApiResponse({ status: 200, description: 'Знайдені квитки зі зв’язками' })
  findWithFilters(
    @Query('benefit') benefit?: string,
    @Query('eventTitle') eventTitle?: string,
  ) {
    return this.ticketsService.findTicketsWithFilters(benefit, eventTitle);
  }

  // Публічний перегляд детальних зв'язків
  @Public()
  @Get(':id/relations')
  @ApiOperation({ summary: 'Отримати квиток із пов’язаною подією' })
  @ApiParam({ name: 'id', description: 'UUID квитка', example: 'a1b2c3d4-...' })
  @ApiResponse({ status: 200, description: 'Квиток із полем event' })
  @ApiResponse({ status: 404, description: 'Квиток не знайдено' })
  findOneRelations(@Param('id', ParseUUIDPipe) id: string) {
    return this.ticketsService.findOneWithRelations(id);
  }

  // Публічний перегляд повного агрегата
  @Public()
  @Get(':id/full')
  @ApiOperation({
    summary: 'Повний агрегат квитка',
    description: 'Повертає квиток разом із подією, перевагами та деталями посадки.',
  })
  @ApiParam({ name: 'id', description: 'UUID квитка' })
  @ApiResponse({ status: 200, description: 'Квиток з усіма зв’язками' })
  @ApiResponse({ status: 404, description: 'Квиток не знайдено' })
  findFullAggregate(@Param('id', ParseUUIDPipe) id: string) {
    return this.ticketsService.findFullAggregate(id);
  }

  // Привілейоване створення квитка (ORGANIZER, ADMIN)
  @Roles(Role.ORGANIZER, Role.ADMIN)
  @Post()
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Створити квиток' })
  @ApiResponse({ status: 201, description: 'Квиток створено' })
  @ApiResponse({ status: 400, description: 'Некоректні дані (наприклад, від’ємна ціна)' })
  @ApiResponse({ status: 401, description: 'Відсутній або недійсний токен' })
  @ApiResponse({ status: 403, description: 'Недостатньо прав' })
  create(@Body() dto: CreateTicketDto) {
    return this.ticketsService.create(dto);
  }

  // Публічний перегляд списку квитків
  @Public()
  @Get()
  @ApiOperation({ summary: 'Пагінований список квитків' })
  @ApiResponse({ status: 200, description: 'Об’єкт { data, total, page, limit }' })
  findAll(@Query() pagination: PaginationQueryDto) {
    return this.ticketsService.findAll(pagination);
  }

  // Публічний перегляд конкретного квитка
  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Отримати квиток за ID' })
  @ApiParam({ name: 'id', description: 'UUID квитка' })
  @ApiResponse({ status: 200, description: 'Квиток зі зв’язками' })
  @ApiResponse({ status: 400, description: 'ID не є UUID' })
  @ApiResponse({ status: 404, description: 'Квиток не знайдено' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.ticketsService.findOne(id);
  }

  // Привілейоване оновлення квитка (ORGANIZER, ADMIN)
  @Roles(Role.ORGANIZER, Role.ADMIN)
  @Patch(':id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Оновити квиток' })
  @ApiParam({ name: 'id', description: 'UUID квитка' })
  @ApiResponse({ status: 200, description: 'Оновлений квиток' })
  @ApiResponse({ status: 400, description: 'Некоректні дані' })
  @ApiResponse({ status: 404, description: 'Квиток не знайдено' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTicketDto,
  ) {
    return this.ticketsService.update(id, dto);
  }

  // Привілейоване видалення квитка (ORGANIZER, ADMIN)
  @Roles(Role.ORGANIZER, Role.ADMIN)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Видалити квиток' })
  @ApiParam({ name: 'id', description: 'UUID квитка' })
  @ApiResponse({ status: 204, description: 'Квиток видалено' })
  @ApiResponse({ status: 404, description: 'Квиток не знайдено' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.ticketsService.remove(id);
  }
}
