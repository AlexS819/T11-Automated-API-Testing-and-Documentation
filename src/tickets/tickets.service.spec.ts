import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { TicketEntity } from './entities/ticket.entity';
import { EventEntity } from './entities/event.entity';
import { BenefitEntity } from './entities/benefit.entity';
import { SeatPlacementEntity } from './entities/seat-placement.entity';

describe('TicketsService', () => {
  let service: TicketsService;
  let ticketRepo: any;
  let eventRepo: any;
  let dataSource: any;
  let manager: any;
  let queryBuilder: any;

  const ticketId = '5c1f0a8e-3b7d-4a62-9d1e-2f4b6c8d0e11';
  const eventId = '8a2d4c60-1f3e-4b59-8a7c-9d0e1f2a3b4c';

  const existingTicket = {
    id: ticketId,
    title: 'VIP-квиток · Atlas Weekend',
    price: 2500,
    venue: 'ВДНГ, павільйон 1',
    sector: 1,
    seatNumber: 10,
    isSold: false,
  };

  const existingEvent = {
    id: eventId,
    title: 'Atlas Weekend 2026',
    location: 'ВДНГ, Київ',
    eventDate: new Date('2026-07-15T18:00:00.000Z'),
  };

  beforeEach(async () => {
    queryBuilder = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getOne: jest.fn(),
      getMany: jest.fn(),
    };

    manager = {
      findOne: jest.fn(),
      create: jest.fn((_entity, data) => ({ ...data })),
      save: jest.fn(async (entity) => {
        if (entity.title) {
          return { ...entity, id: ticketId };
        }
        if (entity.name) {
          return { ...entity, id: 'benefit-uuid' };
        }
        return { ...entity, id: 'seat-uuid' };
      }),
    };

    ticketRepo = {
      create: jest.fn((data) => ({ ...data })),
      save: jest.fn(async (entity) => ({ ...entity, id: ticketId })),
      findOne: jest.fn(),
      findAndCount: jest.fn(),
      remove: jest.fn(),
      createQueryBuilder: jest.fn(() => queryBuilder),
    };
    eventRepo = {
      create: jest.fn((data) => ({ ...data })),
      save: jest.fn(async (entity) => ({ ...entity, id: eventId })),
      find: jest.fn(),
    };

    dataSource = {
      transaction: jest.fn(async (callback) => callback(manager)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TicketsService,
        { provide: getRepositoryToken(TicketEntity), useValue: ticketRepo },
        { provide: getRepositoryToken(EventEntity), useValue: eventRepo },
        { provide: getRepositoryToken(BenefitEntity), useValue: {} },
        { provide: getRepositoryToken(SeatPlacementEntity), useValue: {} },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();

    service = module.get<TicketsService>(TicketsService);
  });

  describe('create', () => {
    it('створює квиток у транзакції та повертає збережений запис', async () => {
      const dto = {
        title: 'VIP-квиток · Atlas Weekend',
        price: 2500,
        venue: 'ВДНГ, павільйон 1',
        sector: 1,
        seatNumber: 10,
      };

      const result = await service.create(dto);

      expect(manager.create).toHaveBeenCalledWith(
        TicketEntity,
        expect.objectContaining({
          title: dto.title,
          price: 2500,
          isSold: false,
        }),
      );
      expect(manager.save).toHaveBeenCalledTimes(1);
      expect(result).toEqual(expect.objectContaining({ id: ticketId, title: dto.title }));
    });

    it("зберігає подію, нові переваги та посадку в одній транзакції", async () => {
      manager.findOne.mockImplementation((entity, options) => {
        if (entity === EventEntity) return Promise.resolve(existingEvent);
        if (entity === BenefitEntity && options.where.name === 'VIP-лаунж') {
          return Promise.resolve(null);
        }
        return Promise.resolve(null);
      });

      const result = await service.create({
        title: 'VIP-квиток · Atlas Weekend',
        price: 2500,
        venue: 'ВДНГ, павільйон 1',
        sector: 1,
        seatNumber: 10,
        eventId,
        benefitNames: ['VIP-лаунж'],
        seatPlacement: { row: 'A', entranceGate: 'Брама 2' },
      });

      expect(manager.findOne).toHaveBeenCalledWith(EventEntity, { where: { id: eventId } });
      expect(manager.create).toHaveBeenCalledWith(BenefitEntity, { name: 'VIP-лаунж' });
      expect(manager.create).toHaveBeenCalledWith(
        SeatPlacementEntity,
        expect.objectContaining({ row: 'A', ticket: expect.objectContaining({ id: ticketId }) }),
      );
      expect(manager.save).toHaveBeenCalledTimes(3);
      expect(result.id).toBe(ticketId);
    });

    it('не зберігає квиток, якщо вказаної події не існує', async () => {
      manager.findOne.mockResolvedValue(null);

      await expect(
        service.create({
          title: 'Стандарт · Atlas Weekend',
          price: 890,
          venue: 'ВДНГ, павільйон 1',
          sector: 3,
          seatNumber: 42,
          eventId: '00000000-0000-4000-8000-000000000000',
        }),
      ).rejects.toThrow(NotFoundException);

      expect(manager.save).not.toHaveBeenCalled();
    });

    it('відкочує транзакцію, якщо ціна від’ємна', async () => {
      await expect(
        service.create({
          title: 'Помилковий квиток',
          price: -100,
          venue: 'ВДНГ',
          sector: 1,
          seatNumber: 1,
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('events', () => {
    it('створює подію та перетворює дату з рядка', async () => {
      await service.createEvent({
        title: 'Atlas Weekend 2026',
        location: 'ВДНГ, Київ',
        eventDate: '2026-07-15T18:00:00.000Z',
      });

      expect(eventRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ eventDate: new Date('2026-07-15T18:00:00.000Z') }),
      );
      expect(eventRepo.save).toHaveBeenCalled();
    });

    it('повертає події разом із квитками', async () => {
      eventRepo.find.mockResolvedValue([existingEvent]);

      const result = await service.findAllEvents();

      expect(eventRepo.find).toHaveBeenCalledWith({ relations: ['tickets'] });
      expect(result).toEqual([existingEvent]);
    });
  });

  describe('findOne', () => {
    it('повертає квиток разом із подією, перевагами та посадкою', async () => {
      queryBuilder.getOne.mockResolvedValue(existingTicket);

      const result = await service.findOne(ticketId);

      expect(ticketRepo.createQueryBuilder).toHaveBeenCalledWith('ticket');
      expect(queryBuilder.where).toHaveBeenCalledWith('ticket.id = :id', { id: ticketId });
      expect(result).toBe(existingTicket);
    });

    it('викидає NotFoundException із ID у повідомленні, якщо квитка немає', async () => {
      queryBuilder.getOne.mockResolvedValue(null);
      const missingId = '11111111-2222-4333-8444-555555555555';

      await expect(service.findOne(missingId)).rejects.toThrow(
        new NotFoundException(`Квиток із ID "${missingId}" не знайдено`),
      );
    });

    it('шукає квиток із пов’язаною подією через findOne', async () => {
      ticketRepo.findOne.mockResolvedValue({ ...existingTicket, event: existingEvent });

      const result = await service.findOneWithRelations(ticketId);

      expect(ticketRepo.findOne).toHaveBeenCalledWith({
        where: { id: ticketId },
        relations: ['event'],
      });
      expect(result.event).toEqual(existingEvent);
    });

    it('не знаходить квиток із relations, якщо його немає', async () => {
      ticketRepo.findOne.mockResolvedValue(null);

      await expect(service.findOneWithRelations(ticketId)).rejects.toThrow(NotFoundException);
    });
  });

  describe('filters', () => {
    it('додає ILIKE-умови для переваги та назви події', async () => {
      queryBuilder.getMany.mockResolvedValue([existingTicket]);

      const result = await service.findTicketsWithFilters('VIP', 'Atlas');

      expect(queryBuilder.andWhere).toHaveBeenCalledWith('benefit.name ILIKE :benefitName', {
        benefitName: '%VIP%',
      });
      expect(queryBuilder.andWhere).toHaveBeenCalledWith('event.title ILIKE :eventTitle', {
        eventTitle: '%Atlas%',
      });
      expect(result).toEqual([existingTicket]);
    });
  });

  describe('findAll', () => {
    it('використовує першу сторінку й ліміт 10 за замовчуванням', async () => {
      ticketRepo.findAndCount.mockResolvedValue([[existingTicket], 1]);

      const result = await service.findAll({});

      expect(ticketRepo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 0, take: 10 }),
      );
      expect(result).toEqual({ data: [existingTicket], total: 1, page: 1, limit: 10 });
    });

    it('рахує зсув для третьої сторінки з лімітом 5', async () => {
      ticketRepo.findAndCount.mockResolvedValue([[], 0]);

      await service.findAll({ page: 3, limit: 5 });

      expect(ticketRepo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 10, take: 5 }),
      );
    });
  });

  describe('update', () => {
    it('оновлює знайдений квиток', async () => {
      ticketRepo.findOne.mockResolvedValue({ ...existingTicket });

      const result = await service.update(ticketId, { price: 2700 });

      expect(ticketRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ price: 2700, id: ticketId }),
      );
      expect(result.price).toBe(2700);
    });

    it('не оновлює неіснуючий квиток', async () => {
      ticketRepo.findOne.mockResolvedValue(null);

      await expect(service.update(ticketId, { price: 2700 })).rejects.toThrow(
        NotFoundException,
      );
      expect(ticketRepo.save).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('видаляє знайдений квиток', async () => {
      ticketRepo.findOne.mockResolvedValue(existingTicket);

      await service.remove(ticketId);

      expect(ticketRepo.remove).toHaveBeenCalledWith(existingTicket);
    });
  });
});
