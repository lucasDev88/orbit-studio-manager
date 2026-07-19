import { OrbitClient } from "./app/OrbitClient";

async function bootstrap() {
    const app = new OrbitClient();

    await app.start();
}

bootstrap();