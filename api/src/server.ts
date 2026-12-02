import 'dotenv/config';
import { createApp } from './app';
import { startBillingJob } from './jobs/billingJob';
import { prisma } from './utils/prisma';

const port = Number(process.env.PORT) || 4000;
const app = createApp();
const billingTask = startBillingJob();

const server = app.listen(port, () => {
  console.log(`KosKu API berjalan pada http://localhost:${port}/api/v1`);
});

async function shutdown() {
  billingTask.stop();
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
