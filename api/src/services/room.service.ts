import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Prisma, RoomStatus } from '@prisma/client';
import { AppError } from '../utils/AppError';
import {
  detectFileTypeFromBuffer,
  ensureUploadDirs,
  getRoomsUploadDir,
  safeDeleteFile,
} from '../utils/fileValidation';
import { buildPaginationMeta } from '../utils/pagination';
import { prisma } from '../utils/prisma';

function formatRoom(room: any) {
  return {
    id: room.id,
    propertyId: room.propertyId,
    roomNumber: room.roomNumber,
    type: room.type,
    monthlyPrice: Number(room.monthlyPrice).toFixed(2),
    status: room.status,
    photoPaths: room.photoPaths,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
    property: room.property
      ? {
          id: room.property.id,
          ownerId: room.property.ownerId,
          name: room.property.name,
          address: room.property.address,
          city: room.property.city,
          rules: room.property.rules,
          isActive: room.property.isActive,
        }
      : undefined,
    facilities: room.roomFacilities
      ? room.roomFacilities.map((rf: any) => ({
          id: rf.facility.id,
          name: rf.facility.name,
        }))
      : [],
  };
}

export async function listFacilities() {
  return prisma.facility.findMany({
    orderBy: { name: 'asc' },
  });
}

export async function listRooms(query: {
  page: number;
  limit: number;
  q?: string;
  city?: string;
  type?: string;
  minPrice?: number;
  maxPrice?: number;
  available?: boolean;
  sort: 'monthlyPrice' | '-monthlyPrice' | 'createdAt' | '-createdAt';
}) {
  const where: Prisma.RoomWhereInput = {
    property: {
      isActive: true,
    },
  };

  if (query.q) {
    where.OR = [
      { roomNumber: { contains: query.q, mode: 'insensitive' } },
      { type: { contains: query.q, mode: 'insensitive' } },
      { property: { name: { contains: query.q, mode: 'insensitive' }, isActive: true } },
      { property: { address: { contains: query.q, mode: 'insensitive' }, isActive: true } },
      { property: { city: { contains: query.q, mode: 'insensitive' }, isActive: true } },
    ];
  }

  if (query.city) {
    where.property = {
      isActive: true,
      city: { contains: query.city, mode: 'insensitive' },
    };
  }

  if (query.type) {
    where.type = { contains: query.type, mode: 'insensitive' };
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.monthlyPrice = {};
    if (query.minPrice !== undefined) {
      where.monthlyPrice.gte = query.minPrice;
    }
    if (query.maxPrice !== undefined) {
      where.monthlyPrice.lte = query.maxPrice;
    }
  }

  if (query.available === true) {
    where.status = RoomStatus.AVAILABLE;
  } else if (query.available === false) {
    where.status = { not: RoomStatus.AVAILABLE };
  }

  const orderDir = query.sort.startsWith('-') ? 'desc' : 'asc';
  const orderField = query.sort.replace(/^-/, '') as 'monthlyPrice' | 'createdAt';

  const [total, rooms] = await Promise.all([
    prisma.room.count({ where }),
    prisma.room.findMany({
      where,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      orderBy: { [orderField]: orderDir },
      include: {
        property: true,
        roomFacilities: { include: { facility: true } },
      },
    }),
  ]);

  return {
    data: rooms.map(formatRoom),
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

export async function getRoomById(id: string) {
  const room = await prisma.room.findUnique({
    where: { id },
    include: {
      property: true,
      roomFacilities: { include: { facility: true } },
    },
  });

  if (!room) {
    throw AppError.notFound('Kamar tidak ditemukan');
  }

  return formatRoom(room);
}

export async function createRoom(
  ownerId: string,
  input: {
    propertyId: string;
    roomNumber: string;
    type: string;
    monthlyPrice: number;
    facilityIds: string[];
  },
) {
  const property = await prisma.property.findUnique({ where: { id: input.propertyId } });
  if (!property) {
    throw AppError.notFound('Properti tidak ditemukan');
  }
  if (property.ownerId !== ownerId) {
    throw AppError.forbidden('Anda tidak berhak menambah kamar pada properti milik pemilik lain');
  }

  const existing = await prisma.room.findUnique({
    where: {
      propertyId_roomNumber: {
        propertyId: input.propertyId,
        roomNumber: input.roomNumber,
      },
    },
  });
  if (existing) {
    throw AppError.conflict('Nomor kamar sudah digunakan pada properti ini', 'DUPLICATE_ROOM_NUMBER');
  }

  const uniqueFacilityIds = Array.from(new Set(input.facilityIds));
  if (uniqueFacilityIds.length > 0) {
    const count = await prisma.facility.count({
      where: { id: { in: uniqueFacilityIds } },
    });
    if (count !== uniqueFacilityIds.length) {
      throw AppError.badRequest('Terdapat facilityId yang tidak valid', [
        { path: 'facilityIds', message: 'Sebagian fasilitas tidak ditemukan' },
      ]);
    }
  }

  const created = await prisma.room.create({
    data: {
      propertyId: input.propertyId,
      roomNumber: input.roomNumber,
      type: input.type,
      monthlyPrice: input.monthlyPrice,
      status: RoomStatus.AVAILABLE,
      roomFacilities: {
        create: uniqueFacilityIds.map((facilityId) => ({ facilityId })),
      },
    },
    include: {
      property: true,
      roomFacilities: { include: { facility: true } },
    },
  });

  return formatRoom(created);
}

export async function updateRoom(
  roomId: string,
  ownerId: string,
  input: {
    roomNumber?: string;
    type?: string;
    monthlyPrice?: number;
    status?: RoomStatus;
    facilityIds?: string[];
  },
) {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: { property: true },
  });
  if (!room) {
    throw AppError.notFound('Kamar tidak ditemukan');
  }
  if (room.property.ownerId !== ownerId) {
    throw AppError.forbidden('Anda tidak berhak mengubah kamar milik pemilik lain');
  }

  if (input.roomNumber && input.roomNumber !== room.roomNumber) {
    const dup = await prisma.room.findUnique({
      where: {
        propertyId_roomNumber: {
          propertyId: room.propertyId,
          roomNumber: input.roomNumber,
        },
      },
    });
    if (dup) {
      throw AppError.conflict('Nomor kamar sudah digunakan pada properti ini', 'DUPLICATE_ROOM_NUMBER');
    }
  }

  if (input.facilityIds) {
    const uniqueFacilityIds = Array.from(new Set(input.facilityIds));
    const count = await prisma.facility.count({
      where: { id: { in: uniqueFacilityIds } },
    });
    if (count !== uniqueFacilityIds.length) {
      throw AppError.badRequest('Terdapat facilityId yang tidak valid', [
        { path: 'facilityIds', message: 'Sebagian fasilitas tidak ditemukan' },
      ]);
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (input.facilityIds !== undefined) {
      await tx.roomFacility.deleteMany({ where: { roomId } });
      const uniqueFacilityIds = Array.from(new Set(input.facilityIds));
      if (uniqueFacilityIds.length > 0) {
        await tx.roomFacility.createMany({
          data: uniqueFacilityIds.map((facilityId) => ({ roomId, facilityId })),
        });
      }
    }

    return tx.room.update({
      where: { id: roomId },
      data: {
        roomNumber: input.roomNumber,
        type: input.type,
        monthlyPrice: input.monthlyPrice,
        status: input.status,
      },
      include: {
        property: true,
        roomFacilities: { include: { facility: true } },
      },
    });
  });

  return formatRoom(updated);
}

export async function deleteRoom(roomId: string, ownerId: string): Promise<void> {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: { property: true },
  });
  if (!room) {
    throw AppError.notFound('Kamar tidak ditemukan');
  }
  if (room.property.ownerId !== ownerId) {
    throw AppError.forbidden('Anda tidak berhak menghapus kamar milik pemilik lain');
  }
  if (room.status === RoomStatus.OCCUPIED) {
    throw AppError.conflict('Kamar yang sedang terisi tidak dapat dihapus', 'ROOM_OCCUPIED');
  }

  const activeRental = await prisma.rental.findFirst({
    where: {
      status: 'ACTIVE',
      request: { roomId },
    },
  });
  if (activeRental) {
    throw AppError.conflict('Kamar yang memiliki sewa aktif tidak dapat dihapus', 'ROOM_OCCUPIED');
  }

  await prisma.room.delete({ where: { id: roomId } });
}

export async function uploadRoomPhoto(
  roomId: string,
  ownerId: string,
  file: Express.Multer.File | undefined,
) {
  if (!file) {
    throw AppError.badRequest('Berkas foto wajib diunggah', [
      { path: 'file', message: 'Berkas foto wajib diunggah' },
    ]);
  }

  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: { property: true },
  });
  if (!room) {
    throw AppError.notFound('Kamar tidak ditemukan');
  }
  if (room.property.ownerId !== ownerId) {
    throw AppError.forbidden('Anda tidak berhak mengunggah foto ke kamar milik pemilik lain');
  }
  if (room.photoPaths.length >= 5) {
    throw AppError.badRequest('Maksimal 5 foto per kamar', [
      { path: 'file', message: 'Maksimal 5 foto per kamar sudah tercapai' },
    ]);
  }

  const detected = detectFileTypeFromBuffer(file.buffer);
  if (!detected || (detected.mimeType !== 'image/jpeg' && detected.mimeType !== 'image/png')) {
    throw AppError.badRequest('Format berkas tidak valid. Hanya JPG dan PNG yang diperbolehkan.', [
      { path: 'file', message: 'Hanya berkas JPG atau PNG asli yang diizinkan' },
    ]);
  }

  ensureUploadDirs();
  const filename = `${crypto.randomUUID()}${detected.extension}`;
  const absolutePath = path.join(getRoomsUploadDir(), filename);
  const publicPath = `/uploads/rooms/${filename}`;

  fs.writeFileSync(absolutePath, file.buffer);

  try {
    const updated = await prisma.room.update({
      where: { id: roomId },
      data: {
        photoPaths: { push: publicPath },
      },
    });
    return {
      photoPath: publicPath,
      photoPaths: updated.photoPaths,
    };
  } catch (err) {
    safeDeleteFile(absolutePath);
    throw err;
  }
}
