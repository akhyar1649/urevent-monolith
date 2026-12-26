import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  app.setGlobalPrefix("api/v1");
  app.use(cookieParser());
  app.use(helmet());
  app.enableCors({ origin: config.get<string>("WEB_ORIGIN", "http://localhost:3000"), credentials: true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
  const swaggerConfig = new DocumentBuilder().setTitle("urevent API").setDescription("Event discovery, ticketing, payment, ticketing, and check-in API").setVersion("1.0").addCookieAuth("urevent_access").build();
  SwaggerModule.setup("docs", app, SwaggerModule.createDocument(app, swaggerConfig));
  await app.listen(config.get<number>("PORT", 4000));
}

void bootstrap();
