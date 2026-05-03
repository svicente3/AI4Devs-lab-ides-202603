import fs from 'fs';
import { prisma } from './src/db';

afterAll(async () => {
  try {
    await prisma.candidate.deleteMany({
      where: { email: { endsWith: '@example.test' } },
    });
  } catch {
    /* Ignore when DATABASE_URL is missing or Postgres is unreachable */
  }

  await prisma.$disconnect().catch(() => undefined);

  const dir = process.env.UPLOAD_DIR;
  if (dir && fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
