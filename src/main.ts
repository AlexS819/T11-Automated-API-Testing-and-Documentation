import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { join } from 'path';
import * as cookieParser from 'cookie-parser';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.use(cookieParser());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // client.html лежить у public/ і відкривається як http://localhost:3000/
  app.useStaticAssets(join(__dirname, '..', 'public'), { index: 'client.html' });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Афіша API')
    .setDescription(
      'Документація REST API сервісу з продажу квитків на події: каталог подій, '
        + 'квитки, переваги, посадкові місця, бронювання та нотифікації.',
    )
    .setVersion('1.0')
    .addTag('Квитки та події', 'Каталог подій і квитків')
    .addTag('Бронювання', 'Бронювання місця з WebSocket-сповіщенням')
    .addTag('Автентифікація', 'Реєстрація, вхід і профіль користувача')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Вставте accessToken, отриманий через POST /auth/login',
      },
      'access-token',
    )
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      tagsSorter: 'alpha',
    },
  });

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`Застосунок успішно запущено на порту ${port}`);
  console.log(`Swagger UI: http://localhost:${port}/api/docs`);
}
bootstrap();
