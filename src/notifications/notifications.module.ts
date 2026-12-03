import { Module } from '@nestjs/common';
import { TicketsModule } from '../tickets/tickets.module';
import { NotificationsController } from './notifications.controller';
import { ReservationsController } from './reservations.controller';
import { NotificationsService } from './notifications.service';
import { EventsGateway } from './notifications.gateway';
import { MailService } from './mail.service';

@Module({
  imports: [TicketsModule],
  controllers: [NotificationsController, ReservationsController],
  providers: [NotificationsService, EventsGateway, MailService],
  exports: [NotificationsService, EventsGateway],
})
export class NotificationsModule {}
