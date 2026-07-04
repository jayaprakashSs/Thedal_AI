import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Clean existing database
  await prisma.metric.deleteMany({});
  await prisma.user.deleteMany({});

  // Seed default user
  const passwordHash = await bcrypt.hash('password123', 10);
  const user = await prisma.user.create({
    data: {
      email: 'admin@example.com',
      name: 'Admin User',
      passwordHash,
    },
  });

  console.log(`Created default user: ${user.email} with password: password123`);

  // Seed mock metric data (30 days of Revenue and Signups)
  const now = new Date();
  const metrics = [];

  for (let i = 29; i >= 0; i--) {
    const timestamp = new Date(now);
    timestamp.setDate(now.getDate() - i);
    timestamp.setHours(0, 0, 0, 0);

    // Random walk for Revenue
    const revenueBase = 5000 + Math.sin(i * 0.5) * 1500;
    const revenueNoise = Math.random() * 1000 - 500;
    const revenue = Math.max(1000, Math.round(revenueBase + revenueNoise));

    // Random walk for Signups
    const signupBase = 120 + Math.cos(i * 0.4) * 40;
    const signupNoise = Math.random() * 30 - 15;
    const signups = Math.max(10, Math.round(signupBase + signupNoise));

    metrics.push({
      category: 'revenue',
      value: revenue,
      timestamp,
    });

    metrics.push({
      category: 'signups',
      value: signups,
      timestamp,
    });
  }

  await prisma.metric.createMany({
    data: metrics,
  });

  console.log(`Seeded ${metrics.length} metrics data points.`);
  console.log('Database seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
