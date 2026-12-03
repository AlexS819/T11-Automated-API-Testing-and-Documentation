import { Test, TestingModule } from '@nestjs/testing';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';

describe('TicketsController', () => {
  let controller: TicketsController;
  let service: Record<string, jest.Mock>;

  const ticketId = '5c1f0a8e-3b7d-4a62-9d1e-2f4b6c8d0e11';
  const ticket = {
    id: ticketId,
    title: 'VIP-квиток · Atlas Weekend',
    price: 2500,
  };

  beforeEach(async () => {
    service = {
      create: jest.fn().mockResolvedValue(ticket),
      createTransactional: jest.fn().mockResolvedValue(ticket),
      createEvent: jest.fn().mockResolvedValue({ id: 'event-uuid', title: 'Atlas Weekend 2026' }),
      findAll: jest.fn().mockResolvedValue({ data: [ticket], total: 1, page: 1, limit: 10 }),
      findAllEvents: jest.fn().mockResolvedValue([]),
      findOne: jest.fn().mockResolvedValue(ticket),
      findOneWithRelations: jest.fn().mockResolvedValue(ticket),
      findFullAggregate: jest.fn().mockResolvedValue(ticket),
      findTicketsWithFilters: jest.fn().mockResolvedValue([ticket]),
      update: jest.fn().mockResolvedValue({ ...ticket, price: 2700 }),
      remove: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TicketsController],
      providers: [{ provide: TicketsService, useValue: service }],
    }).compile();

    controller = module.get<TicketsController>(TicketsController);
  });

  it('передає DTO створення квитка в сервіс', async () => {
    const dto = {
      title: 'VIP-квиток · Atlas Weekend',
      price: 2500,
      venue: 'ВДНГ, павільйон 1',
      sector: 1,
      seatNumber: 10,
    };

    const result = await controller.create(dto);

    expect(service.create).toHaveBeenCalledWith(dto);
    expect(result).toBe(ticket);
  });

  it('передає прапорець simulateFailure у транзакційне створення', async () => {
    const dto = {
      title: 'Стандарт · Atlas Weekend',
      price: 890,
      venue: 'ВДНГ, павільйон 1',
      sector: 3,
      seatNumber: 42,
    };

    await controller.createTransactional(dto, 'true');

    expect(service.createTransactional).toHaveBeenCalledWith(dto, true);
  });

  it('передає пагінацію в сервіс списку', async () => {
    const pagination = { page: 2, limit: 5 };

    await controller.findAll(pagination);

    expect(service.findAll).toHaveBeenCalledWith(pagination);
  });

  it('шукає квиток за переданим ID', async () => {
    await controller.findOne(ticketId);

    expect(service.findOne).toHaveBeenCalledWith(ticketId);
  });

  it('передає фільтри пошуку в сервіс', async () => {
    await controller.findWithFilters('VIP', 'Atlas');

    expect(service.findTicketsWithFilters).toHaveBeenCalledWith('VIP', 'Atlas');
  });

  it('повертає повний агрегат квитка', async () => {
    const result = await controller.findFullAggregate(ticketId);

    expect(service.findFullAggregate).toHaveBeenCalledWith(ticketId);
    expect(result).toBe(ticket);
  });

  it('створює подію через сервіс', async () => {
    const dto = {
      title: 'Atlas Weekend 2026',
      location: 'ВДНГ, Київ',
      eventDate: '2026-07-15T18:00:00.000Z',
    };

    const result = await controller.createEvent(dto);

    expect(service.createEvent).toHaveBeenCalledWith(dto);
    expect(result).toEqual({ id: 'event-uuid', title: 'Atlas Weekend 2026' });
  });

  it('оновлює квиток через сервіс', async () => {
    const result = await controller.update(ticketId, { price: 2700 });

    expect(service.update).toHaveBeenCalledWith(ticketId, { price: 2700 });
    expect(result.price).toBe(2700);
  });

  it('видаляє квиток за ID і не повертає тіло', async () => {
    const result = await controller.remove(ticketId);

    expect(service.remove).toHaveBeenCalledWith(ticketId);
    expect(result).toBeUndefined();
  });
});
