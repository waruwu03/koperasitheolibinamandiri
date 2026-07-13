import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seed() {
  console.log('Seeding initial admin user...');
  
  // Check if admin already exists
  const existingAdmin = await prisma.user.findUnique({
    where: { username: 'admin' }
  });

  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        username: 'admin',
        password: 'password123',
        role: 'ADMIN'
      }
    });
    console.log('Admin user created: username="admin", password="password123"');
  } else {
    console.log('Admin user already exists.');
  }

  // Create one dummy Karyawan for testing mobile app
  const existingKaryawan = await prisma.user.findUnique({
    where: { username: 'karyawan1' }
  });

  if (!existingKaryawan) {
    await prisma.user.create({
      data: {
        username: 'karyawan1',
        password: 'password123',
        role: 'KARYAWAN',
        employee: {
          create: {
            name: 'Budi Santoso',
            routes: 'Jalan Merdeka, Pasar Raya'
          }
        }
      }
    });
    console.log('Karyawan user created: username="karyawan1", password="password123"');
  } else {
    console.log('Karyawan user already exists.');
  }
}

seed()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
