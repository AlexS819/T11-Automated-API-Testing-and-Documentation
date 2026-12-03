import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { TicketsService } from '../tickets/tickets.service';
import { EventsGateway } from './notifications.gateway';
import { MailService } from './mail.service';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let ticketsService: { findOne: jest.Mock; update: jest.Mock };
  let gateway: { emitToRoom: jest.Mock; getStats: jest.Mock };
  let mailService: { sendTicketReceipt: jest.Mock };

  const event = {
    id: '8a2d4c60-1f3e-4b59-8a7c-9d0e1f2a3b4c',
    title: 'Atlas Weekend 2026',
    location: 'ВДНГ, Київ',
    eventDate: new Date('2026-07-15T18:00:00.000Z'),
  };
  const ticket = {
    id: '5c1f0a8e-3b7d-4a62-9d1e-2f4b6c8d0e11',
    title: 'VIP-квиток · Atlas Weekend',
    price: 2500,
    venue: 'ВДНГ, павільйон 1',
    sector: 1,
    seatNumber: 10,
    isSold: false,
    event,
  };

  beforeEach(async () => {
    ticketsService = {
      findOne: jest.fn().mockResolvedValue({ ...ticket }),
      update: jest.fn().mockResolvedValue({ ...ticket, isSold: true }),
    };
    gateway = {
      emitToRoom: jest.fn(),
      getStats: jest.fn().mockReturnValue({
        activeSockets: 2,
        activeRooms: 1,
        rooms: ['queue_8a2d4c60'],
      }),
    };
    mailService = {
      sendTicketReceipt: jest.fn().mockResolvedValue('<message-id@afisha.local>'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: TicketsService, useValue: ticketsService },
        { provide: EventsGateway, useValue: gateway },
        { provide: MailService, useValue: mailService },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  it('бронює місце, відправляє подію в кімнату та лист', async () => {
    const result = await service.reserveTicket(ticket.id, 'client@example.com');

    expect(ticketsService.update).toHaveBeenCalledWith(ticket.id, { isSold: true });
    expect(gateway.emitToRoom).toHaveBeenCalledWith(
      `queue_${event.id}`,
      'ticketReserved',
      expect.objectContaining({ ticketId: ticket.id, customerEmail: 'client@example.com' }),
    );
    expect(mailService.sendTicketReceipt).toHaveBeenCalledWith(
      expect.objectContaining({ ticketId: ticket.id, customerEmail: 'client@example.com' }),
    );
    expect(result).toMatchObject({
      roomId: `queue_${event.id}`,
      emailMessageId: '<message-id@afisha.local>',
    });
    expect(service.getSystemSnapshot().lastReservation).toMatchObject({
      ticketId: ticket.id,
    });
  });

  it('не бронює квиток без прив’язки до події', async () => {
    ticketsService.findOne.mockResolvedValue({ ...ticket, event: null });

    await expect(
      service.reserveTicket(ticket.id, 'client@example.com'),
    ).rejects.toThrow(BadRequestException);
    expect(ticketsService.update).not.toHaveBeenCalled();
  });

  it('не бронює вже продане місце', async () => {
    ticketsService.findOne.mockResolvedValue({ ...ticket, isSold: true });

    await expect(
      service.reserveTicket(ticket.id, 'client@example.com'),
    ).rejects.toThrow(ConflictException);
    expect(gateway.emitToRoom).not.toHaveBeenCalled();
  });

  it('віддає знімок стану сервера для SSE', () => {
    const snapshot = service.getSystemSnapshot();

    expect(snapshot).toMatchObject({
      activeSockets: 2,
      activeRooms: 1,
      rooms: ['queue_8a2d4c60'],
      lastReservation: null,
    });
    expect(snapshot.uptimeSeconds).toEqual(expect.any(Number));
  });
});
