import { Injectable, BadRequestException, ConflictException } from '@nestjs/common';
import { MessageEvent } from '@nestjs/common';
import { Observable, map, timer } from 'rxjs';
import { TicketsService } from '../tickets/tickets.service';
import { EventsGateway } from './notifications.gateway';
import { MailService } from './mail.service';

export interface ReservedTicketPayload {
  ticketId: string;
  ticketTitle: string;
  eventId: string;
  eventTitle: string;
  eventLocation: string;
  eventDate: string;
  venue: string;
  sector: number;
  seatNumber: number;
  price: number;
  customerEmail: string;
  reservedAt: string;
}

@Injectable()
export class NotificationsService {
  private lastReservation: ReservedTicketPayload | null = null;

  constructor(
    private readonly ticketsService: TicketsService,
    private readonly eventsGateway: EventsGateway,
    private readonly mailService: MailService,
  ) {}

  systemStream(): Observable<MessageEvent> {
    return timer(0, 5000).pipe(map(() => ({ data: this.getSystemSnapshot() })));
  }

  getSystemSnapshot() {
    const stats = this.eventsGateway.getStats();

    return {
      serverTime: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      activeSockets: stats.activeSockets,
      activeRooms: stats.activeRooms,
      rooms: stats.rooms.slice(0, 10),
      lastReservation: this.lastReservation,
    };
  }

  async reserveTicket(ticketId: string, customerEmail: string) {
    const ticket = await this.ticketsService.findOne(ticketId);

    if (!ticket.event) {
      throw new BadRequestException(
        'Квиток не прив’язаний до події, тому черга queue_<eventId> недоступна',
      );
    }
    if (ticket.isSold) {
      throw new ConflictException(
        `Місце вже заброньовано (квиток ${ticket.id.slice(0, 8)})`,
      );
    }

    const reservedAt = new Date();
    const roomId = `queue_${ticket.event.id}`;
    const appUrl = process.env.APP_URL || 'http://localhost:3000';

    await this.ticketsService.update(ticketId, { isSold: true });

    const payload: ReservedTicketPayload = {
      ticketId: ticket.id,
      ticketTitle: ticket.title,
      eventId: ticket.event.id,
      eventTitle: ticket.event.title,
      eventLocation: ticket.event.location,
      eventDate: new Date(ticket.event.eventDate).toISOString(),
      venue: ticket.venue,
      sector: ticket.sector,
      seatNumber: ticket.seatNumber,
      price: Number(ticket.price),
      customerEmail,
      reservedAt: reservedAt.toISOString(),
    };

    this.eventsGateway.emitToRoom(roomId, 'ticketReserved', payload);

    const messageId = await this.mailService.sendTicketReceipt({
      ticketId: ticket.id,
      eventTitle: ticket.event.title,
      eventLocation: ticket.event.location,
      eventDate: new Date(ticket.event.eventDate),
      venue: ticket.venue,
      sector: ticket.sector,
      seatNumber: ticket.seatNumber,
      price: Number(ticket.price),
      customerEmail,
      qrUrl: `${appUrl}/?ticket=${ticket.id}`,
    });

    this.lastReservation = {
      ticketId: payload.ticketId,
      ticketTitle: payload.ticketTitle,
      eventId: payload.eventId,
      eventTitle: payload.eventTitle,
      eventLocation: payload.eventLocation,
      eventDate: payload.eventDate,
      venue: payload.venue,
      sector: payload.sector,
      seatNumber: payload.seatNumber,
      price: payload.price,
      customerEmail: payload.customerEmail,
      reservedAt: payload.reservedAt,
    };

    return {
      success: true,
      message:
        'Місце заброньовано: сповіщення надіслано в кімнату черги та лист на пошту',
      roomId,
      emailMessageId: messageId,
      reservation: payload,
    };
  }
}
