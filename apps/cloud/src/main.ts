import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    cors: true
  });

  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);

  console.log(
    `Cloud control plane placeholder listening on http://localhost:${port}`
  );
}

void bootstrap();
