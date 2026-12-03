import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Role } from '../users/enums/role.enum';
import { NotificationsService } from './notifications.service';
import { ReserveTicketDto } from './dto/reserve-ticket.dto';

@ApiTags('Бронювання')
@Controller('tickets')
@UseGuards(RolesGuard)
export class ReservationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  // Бронювання місця: WS-подія в queue_<eventId> + HTML-лист із QR-кодом
  @Roles(Role.GUEST, Role.ORGANIZER, Role.ADMIN)
  @Post(':id/reserve')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Забронювати місце',
    description:
      'Позначає квиток проданим, надсилає ticketReserved у кімнату queue_<eventId> і лист із QR-кодом.',
  })
  @ApiParam({ name: 'id', description: 'UUID квитка' })
  @ApiResponse({
    status: 200,
    description: 'Бронювання підтверджено: roomId, emailMessageId, reservation',
  })
  @ApiResponse({ status: 400, description: 'Квиток не прив’язаний до події' })
  @ApiResponse({ status: 401, description: 'Відсутній або недійсний токен' })
  @ApiResponse({ status: 404, description: 'Квиток не знайдено' })
  @ApiResponse({ status: 409, description: 'Місце вже заброньовано' })
  reserve(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReserveTicketDto,
    @CurrentUser('email') currentEmail: string,
  ) {
    return this.notificationsService.reserveTicket(
      id,
      dto.customerEmail || currentEmail,
    );
  }
}
