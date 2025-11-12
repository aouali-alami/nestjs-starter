import { ConfigType } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { appConfig } from './config';
import { setupSwagger, SWAGGER_PATH } from './swagger';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const logger = app.get(Logger);
  const config = app.get<ConfigType<typeof appConfig>>(appConfig.KEY);

  app.useLogger(logger);
  configureApp(app);
  setupSwagger(app);

  await app.listen(config.port);

  logger.log(`API listening on http://localhost:${config.port}`, 'Bootstrap');
  logger.log(`Swagger docs at http://localhost:${config.port}/${SWAGGER_PATH}`, 'Bootstrap');
}

void bootstrap();
