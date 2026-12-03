import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('TicketsController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let organizerToken: string;
  let guestToken: string;
  let eventId: string;
  let ticketId: string;

  const organizer = {
    email: 'e2e.organizer@example.com',
    password: 'organizerPassword123',
  };
  const guest = {
    email: 'e2e.guest@example.com',
    password: 'guestPassword123',
  };

  const clearDatabase = async () => {
    await dataSource.query(
      'TRUNCATE TABLE ticket_benefits, seat_placements, tickets, events, benefits, users CASCADE',
    );
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    dataSource = app.get(DataSource);
    await clearDatabase();
  });

  afterAll(async () => {
    await clearDatabase();
    await app.close();
  });

  it('POST /tickets без токена повертає 401', async () => {
    await request(app.getHttpServer())
      .post('/tickets')
      .send({
        title: 'Квиток без авторизації',
        price: 500,
        venue: 'ВДНГ',
        sector: 1,
        seatNumber: 1,
      })
      .expect(401);
  });

  it('реєструє організатора й отримує accessToken', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ ...organizer, role: 'ORGANIZER' })
      .expect(201);

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send(organizer)
      .expect(200);

    organizerToken = login.body.accessToken;
    expect(organizerToken).toEqual(expect.any(String));
  });

  it('створює подію для квитків', async () => {
    const res = await request(app.getHttpServer())
      .post('/tickets/events')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({
        title: 'Atlas Weekend 2026',
        location: 'ВДНГ, Київ',
        eventDate: '2026-07-15T18:00:00.000Z',
      })
      .expect(201);

    eventId = res.body.id;
    expect(res.body).toMatchObject({
      title: 'Atlas Weekend 2026',
      location: 'ВДНГ, Київ',
    });
  });

  it('POST /tickets з валідними даними створює квиток (201)', async () => {
    const res = await request(app.getHttpServer())
      .post('/tickets')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({
        title: 'VIP-квиток · Atlas Weekend',
        price: 2500,
        venue: 'ВДНГ, павільйон 1',
        sector: 1,
        seatNumber: 10,
        eventId,
        benefitNames: ['VIP-лаунж', 'Welcome drink'],
      })
      .expect(201);

    ticketId = res.body.id;
    expect(res.body).toMatchObject({
      title: 'VIP-квиток · Atlas Weekend',
      price: 2500,
      isSold: false,
    });
    expect(res.body.id).toEqual(expect.any(String));
  });

  it('POST /tickets з від’ємною ціною повертає 400 і масив помилок', async () => {
    const res = await request(app.getHttpServer())
      .post('/tickets')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({
        title: 'Некоректний квиток',
        price: -100,
        venue: 'ВДНГ',
        sector: 2,
        seatNumber: 7,
      })
      .expect(400);

    expect(Array.isArray(res.body.message)).toBe(true);
    expect(res.body.message.length).toBeGreaterThan(0);
  });

  it('POST /tickets без назви повертає 400', async () => {
    await request(app.getHttpServer())
      .post('/tickets')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({
        price: 890,
        venue: 'ВДНГ',
        sector: 3,
        seatNumber: 42,
      })
      .expect(400);
  });

  it('GET /tickets/:id публічно повертає створений квиток', async () => {
    const res = await request(app.getHttpServer())
      .get(`/tickets/${ticketId}`)
      .expect(200);

    expect(res.body).toMatchObject({
      id: ticketId,
      title: 'VIP-квиток · Atlas Weekend',
    });
    expect(res.body.event.id).toBe(eventId);
  });

  it('GET /tickets повертає пагінований список', async () => {
    const res = await request(app.getHttpServer())
      .get('/tickets?page=1&limit=5')
      .expect(200);

    expect(res.body).toMatchObject({ page: 1, limit: 5 });
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.total).toBeGreaterThanOrEqual(1);
  });

  it('гість не може створити квиток: 403', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ ...guest, role: 'GUEST' })
      .expect(201);

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send(guest)
      .expect(200);
    guestToken = login.body.accessToken;

    await request(app.getHttpServer())
      .post('/tickets')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        title: 'Квиток від гостя',
        price: 500,
        venue: 'ВДНГ',
        sector: 1,
        seatNumber: 5,
      })
      .expect(403);
  });
});
