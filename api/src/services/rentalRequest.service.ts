import { InvoiceStatus, Prisma, RentalStatus, RequestStatus, Role, RoomStatus } from '@prisma/client';
import { AppError } from '../utils/AppError';
import { buildPaginationMeta } from '../utils/pagination';
import { prisma } from '../utils/prisma';

export function addMonthsUtc(baseDate: Date, monthsToAdd: number): Date {
  const year = baseDate.getUTCFullYear();
  const month = baseDate.getUTCMonth();
  const day = baseDate.getUTCDate();
  const targetMonthIndex = month + monthsToAdd;
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
  return new Date(Date.UTC(targetYear, normalizedMonth, Math.min(day, lastDayOfTargetMonth)));
}

export async function createRentalRequest(
  tenantId: string,
  input: { roomId: string; startDate: Date; months: number },
) {
  return prisma.$transaction(async (tx) => {
    const room = await tx.room.findUnique({
      where: { id: input.roomId },
      include: { property: true },
    });

    if (!room) {
      throw AppError.notFound('Kamar tidak ditemukan');
    }

    if (!room.property.isActive || room.status !== RoomStatus.AVAILABLE) {
      throw AppError.conflict('Kamar tidak tersedia untuk disewa', 'ROOM_NOT_AVAILABLE');
    }

    const existingPending = await tx.rentalRequest.findFirst({
      where: {
        roomId: input.roomId,
        tenantId,
        status: RequestStatus.PENDING,
      },
    });

    if (existingPending) {
      throw AppError.conflict(
        'Anda sudah memiliki pengajuan yang menunggu untuk kamar ini',
        'DUPLICATE_RENTAL_REQUEST',
      );
    }

    return tx.rentalRequest.create({
      data: {
        roomId: input.roomId,
        tenantId,
        startDate: input.startDate,
        months: input.months,
        status: RequestStatus.PENDING,
      },
      include: {
        room: {
          include: {
            property: { select: { id: true, name: true, city: true } },
          },
        },
      },
    });
  });
}

export async function listRentalRequests(
  actor: { id: string; role: Role },
  query: {
    page: number;
    limit: number;
    status?: RequestStatus;
    sort: 'createdAt' | '-createdAt';
  },
) {
  const where: Prisma.RentalRequestWhereInput = {};
  if (actor.role === Role.TENANT) {
    where.tenantId = actor.id;
  } else if (actor.role === Role.OWNER) {
    where.room = { property: { ownerId: actor.id } };
  }

  if (query.status) {
    where.status = query.status;
  }

  const orderDir = query.sort.startsWith('-') ? 'desc' : 'asc';

  const [total, items] = await Promise.all([
    prisma.rentalRequest.count({ where }),
    prisma.rentalRequest.findMany({
      where,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      orderBy: { createdAt: orderDir },
      include: {
        tenant: { select: { id: true, name: true, email: true, phone: true } },
        room: {
          select: {
            id: true,
            roomNumber: true,
            type: true,
            monthlyPrice: true,
            status: true,
            property: { select: { id: true, name: true, city: true, ownerId: true } },
          },
        },
        rental: { select: { id: true, status: true, startDate: true, endDate: true } },
      },
    }),
  ]);

  return {
    data: items.map((item) => ({
      ...item,
      room: {
        ...item.room,
        monthlyPrice: Number(item.room.monthlyPrice).toFixed(2),
      },
    })),
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

export async function cancelRentalRequest(requestId: string, tenantId: string) {
  const reqRecord = await prisma.rentalRequest.findUnique({ where: { id: requestId } });
  if (!reqRecord) {
    throw AppError.notFound('Pengajuan sewa tidak ditemukan');
  }
  if (reqRecord.tenantId !== tenantId) {
    throw AppError.forbidden('Anda tidak berhak membatalkan pengajuan milik penyewa lain');
  }
  if (reqRecord.status !== RequestStatus.PENDING) {
    throw AppError.conflict('Hanya pengajuan berstatus PENDING yang dapat dibatalkan', 'INVALID_STATUS');
  }

  return prisma.rentalRequest.update({
    where: { id: requestId },
    data: { status: RequestStatus.CANCELLED },
  });
}

export async function decideRentalRequest(
  requestId: string,
  ownerId: string,
  input: { decision: 'APPROVE' | 'REJECT'; reason?: string },
) {
  const reqRecord = await prisma.rentalRequest.findUnique({
    where: { id: requestId },
    include: {
      room: { include: { property: true } },
    },
  });

  if (!reqRecord) {
    throw AppError.notFound('Pengajuan sewa tidak ditemukan');
  }

  if (reqRecord.room.property.ownerId !== ownerId) {
    throw AppError.forbidden('Anda tidak berhak memproses pengajuan kamar milik pemilik lain');
  }

  if (reqRecord.status !== RequestStatus.PENDING) {
    throw AppError.conflict('Pengajuan ini sudah diproses sebelumnya', 'INVALID_STATUS');
  }

  if (input.decision === 'REJECT') {
    return prisma.rentalRequest.update({
      where: { id: requestId },
      data: {
        status: RequestStatus.REJECTED,
        rejectionReason: input.reason!,
        decidedAt: new Date(),
      },
    });
  }

  // APPROVE: transaksi atomik
  return prisma.$transaction(async (tx) => {
    const updatedRooms = await tx.room.updateMany({
      where: {
        id: reqRecord.roomId,
        status: RoomStatus.AVAILABLE,
      },
      data: {
        status: RoomStatus.OCCUPIED,
      },
    });

    if (updatedRooms.count !== 1) {
      throw AppError.conflict('Kamar tidak lagi tersedia untuk disetujui', 'ROOM_NOT_AVAILABLE');
    }

    const now = new Date();
    const approvedRequest = await tx.rentalRequest.update({
      where: { id: requestId },
      data: {
        status: RequestStatus.APPROVED,
        decidedAt: now,
      },
    });

    const endDate = addMonthsUtc(reqRecord.startDate, reqRecord.months);
    const rental = await tx.rental.create({
      data: {
        requestId: reqRecord.id,
        startDate: reqRecord.startDate,
        endDate,
        status: RentalStatus.ACTIVE,
      },
    });

    // Tolak otomatis pengajuan PENDING lain untuk kamar yang sama
    await tx.rentalRequest.updateMany({
      where: {
        roomId: reqRecord.roomId,
        status: RequestStatus.PENDING,
        id: { not: reqRecord.id },
      },
      data: {
        status: RequestStatus.REJECTED,
        rejectionReason: 'Kamar telah disetujui untuk penyewa lain',
        decidedAt: now,
      },
    });

    // Terbitkan tagihan bulan pertama secara otomatis dalam transaksi
    await tx.invoice.create({
      data: {
        rentalId: rental.id,
        period: reqRecord.startDate,
        dueDate: reqRecord.startDate,
        amount: reqRecord.room.monthlyPrice,
        status: InvoiceStatus.UNPAID,
      },
    });

    return {
      ...approvedRequest,
      rental,
    };
  });
}
