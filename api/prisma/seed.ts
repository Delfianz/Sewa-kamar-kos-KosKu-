import { PrismaClient, Role, RoomStatus } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('KosKu123!', 12);

  // 1. Seed Users (Admin, 2 Owners, 2 Tenants)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@kosku.id' },
    update: {},
    create: {
      name: 'Admin KosKu',
      email: 'admin@kosku.id',
      phone: '081100000001',
      passwordHash,
      role: Role.ADMIN,
      isActive: true,
    },
  });

  const owner1 = await prisma.user.upsert({
    where: { email: 'pemilik1@kosku.id' },
    update: {},
    create: {
      name: 'Budi Santoso',
      email: 'pemilik1@kosku.id',
      phone: '081200000001',
      passwordHash,
      role: Role.OWNER,
      isActive: true,
    },
  });

  const owner2 = await prisma.user.upsert({
    where: { email: 'pemilik2@kosku.id' },
    update: {},
    create: {
      name: 'Siti Rahma',
      email: 'pemilik2@kosku.id',
      phone: '081200000002',
      passwordHash,
      role: Role.OWNER,
      isActive: true,
    },
  });

  const tenant1 = await prisma.user.upsert({
    where: { email: 'penyewa1@kosku.id' },
    update: {},
    create: {
      name: 'Andi Pratama',
      email: 'penyewa1@kosku.id',
      phone: '081300000001',
      passwordHash,
      role: Role.TENANT,
      isActive: true,
    },
  });

  const tenant2 = await prisma.user.upsert({
    where: { email: 'penyewa2@kosku.id' },
    update: {},
    create: {
      name: 'Dewi Lestari',
      email: 'penyewa2@kosku.id',
      phone: '081300000002',
      passwordHash,
      role: Role.TENANT,
      isActive: true,
    },
  });

  // 2. Seed Facilities
  const facilityNames = [
    'AC',
    'Wi-Fi',
    'Kamar Mandi Dalam',
    'Kasur',
    'Lemari',
    'Meja Belajar',
    'Parkir Motor',
    'Dapur Bersama',
    'Air Panas',
  ];

  const facilities = [];
  for (const name of facilityNames) {
    const facility = await prisma.facility.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    facilities.push(facility);
  }

  const facilityMap = new Map(facilities.map((f) => [f.name, f.id]));

  // 3. Seed Properties
  const existingProp1 = await prisma.property.findFirst({
    where: { ownerId: owner1.id, name: 'Kos Melati Dago' },
  });
  const prop1 =
    existingProp1 ??
    (await prisma.property.create({
      data: {
        ownerId: owner1.id,
        name: 'Kos Melati Dago',
        address: 'Jl. Ir. H. Juanda No. 120, Coblong',
        city: 'Bandung',
        rules: 'Jam malam 23.00 WIB, dilarang merokok di dalam kamar, tamu menginap wajib lapor.',
        isActive: true,
      },
    }));

  const existingProp2 = await prisma.property.findFirst({
    where: { ownerId: owner2.id, name: 'Kos Harmoni Tebet' },
  });
  const prop2 =
    existingProp2 ??
    (await prisma.property.create({
      data: {
        ownerId: owner2.id,
        name: 'Kos Harmoni Tebet',
        address: 'Jl. Tebet Barat Dalam Raya No. 45',
        city: 'Jakarta Selatan',
        rules: 'Khusus karyawan/mahasiswa, menjaga kebersihan area bersama.',
        isActive: true,
      },
    }));

  // 4. Seed Rooms
  const roomsData = [
    {
      propertyId: prop1.id,
      roomNumber: 'A-01',
      type: 'VIP AC',
      monthlyPrice: 1850000,
      status: RoomStatus.AVAILABLE,
      facilityNames: ['AC', 'Wi-Fi', 'Kamar Mandi Dalam', 'Kasur', 'Lemari', 'Air Panas'],
    },
    {
      propertyId: prop1.id,
      roomNumber: 'A-02',
      type: 'Standar',
      monthlyPrice: 1200000,
      status: RoomStatus.AVAILABLE,
      facilityNames: ['Wi-Fi', 'Kasur', 'Lemari', 'Meja Belajar', 'Parkir Motor'],
    },
    {
      propertyId: prop1.id,
      roomNumber: 'B-01',
      type: 'Ekonomis',
      monthlyPrice: 950000,
      status: RoomStatus.MAINTENANCE,
      facilityNames: ['Wi-Fi', 'Kasur', 'Dapur Bersama'],
    },
    {
      propertyId: prop2.id,
      roomNumber: '101',
      type: 'Eksekutif',
      monthlyPrice: 2400000,
      status: RoomStatus.AVAILABLE,
      facilityNames: ['AC', 'Wi-Fi', 'Kamar Mandi Dalam', 'Kasur', 'Lemari', 'Air Panas', 'Parkir Motor'],
    },
    {
      propertyId: prop2.id,
      roomNumber: '102',
      type: 'Standar AC',
      monthlyPrice: 1750000,
      status: RoomStatus.AVAILABLE,
      facilityNames: ['AC', 'Wi-Fi', 'Kasur', 'Lemari', 'Dapur Bersama'],
    },
  ];

  for (const r of roomsData) {
    const existingRoom = await prisma.room.findUnique({
      where: { propertyId_roomNumber: { propertyId: r.propertyId, roomNumber: r.roomNumber } },
    });
    if (!existingRoom) {
      await prisma.room.create({
        data: {
          propertyId: r.propertyId,
          roomNumber: r.roomNumber,
          type: r.type,
          monthlyPrice: r.monthlyPrice,
          status: r.status,
          roomFacilities: {
            create: r.facilityNames
              .map((fname) => facilityMap.get(fname))
              .filter((id): id is string => Boolean(id))
              .map((facilityId) => ({ facilityId })),
          },
        },
      });
    }
  }

  console.log('Seed berhasil:', {
    admin: admin.email,
    owners: [owner1.email, owner2.email],
    tenants: [tenant1.email, tenant2.email],
    properties: [prop1.name, prop2.name],
  });
}

main()
  .catch((err) => {
    console.error('Seed gagal:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
