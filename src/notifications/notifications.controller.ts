import { Controller, Get, MessageEvent, Sse } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Observable } from 'rxjs';
import { Public } from '../auth/decorators/public.decorator';
import { NotificationsService } from './notifications.service';

@ApiTags('Нотифікації')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Public()
  @Sse('events/stream')
  @ApiOperation({
    summary: 'SSE-потік стану сервера',
    description: 'Оновлення кожні 5 секунд: uptime, кількість сокетів і кімнат.',
  })
  @ApiResponse({ status: 200, description: 'text/event-stream із періодичними кадрами' })
  stream(): Observable<MessageEvent> {
    return this.notificationsService.systemStream();
  }

  @Public()
  @Get('system')
  @ApiOperation({ summary: 'Поточний знімок стану сервера' })
  @ApiResponse({ status: 200, description: 'JSON-знімок, що надходить у SSE' })
  system() {
    return this.notificationsService.getSystemSnapshot();
  }
}
