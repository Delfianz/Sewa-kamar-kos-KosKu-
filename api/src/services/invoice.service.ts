import { InvoiceStatus, Prisma, RentalStatus, Role } from '@prisma/client';
import { AppError } from '../utils/AppError';
import { buildPaginationMeta } from '../utils/pagination';
import { prisma } from '../utils/prisma';
import { addMonthsUtc } from './rentalRequest.service';

export async function generateMonthlyInvoices(referenceDate: Date = new Date()): Promise<number> {
  const activeRentals = await prisma.rental.findMany({
    where: {
      status: RentalStatus.ACTIVE,
      startDate: { lte: referenceDate },
    },
    include: {
      request: {
        include: {
          room: { select: { monthlyPrice: true } },
        },
      },
    },
  });

  const rows: Prisma.InvoiceCreateManyInput[] = [];

  for (const rental of activeRentals) {
    const totalMonths = rental.request.months;
    for (let m = 0; m < totalMonths; m++) {
      const periodDate = addMonthsUtc(rental.startDate, m);
      if (periodDate <= referenceDate && periodDate < rental.endDate) {
        rows.push({
          rentalId: rental.id,
          period: periodDate,
          dueDate: periodDate,
          amount: rental.request.room.monthlyPrice,
          status: InvoiceStatus.UNPAID,
        });
      }
    }
  }

  if (rows.length === 0) return 0;

  const result = await prisma.$transaction(async (tx) => {
    return tx.invoice.createMany({
      data: rows,
      skipDuplicates: true,
    });
  });

  return result.count;
}

export async function listInvoices(
  actor: { id: string; role: Role },
  query: {
    page: number;
    limit: number;
    status?: InvoiceStatus;
    sort: 'dueDate' | '-dueDate' | 'createdAt' | '-createdAt';
  },
) {
  const where: Prisma.InvoiceWhereInput = {};
  if (actor.role === Role.TENANT) {
    where.rental = { request: { tenantId: actor.id } };
  } else if (actor.role === Role.OWNER) {
    where.rental = { request: { room: { property: { ownerId: actor.id } } } };
  }

  if (query.status) {
    where.status = query.status;
  }

  const orderDir = query.sort.startsWith('-') ? 'desc' : 'asc';
  const orderField = query.sort.replace(/^-/, '') as 'dueDate' | 'createdAt';

  const [total, items] = await Promise.all([
    prisma.invoice.count({ where }),
    prisma.invoice.findMany({
      where,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      orderBy: { [orderField]: orderDir },
      include: {
        rental: {
          include: {
            request: {
              include: {
                tenant: { select: { id: true, name: true, email: true } },
                room: {
                  select: {
                    id: true,
                    roomNumber: true,
                    type: true,
                    property: { select: { id: true, name: true, city: true, ownerId: true } },
                  },
                },
              },
            },
          },
        },
        paymentProofs: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    }),
  ]);

  return {
    data: items.map((inv) => ({
      ...inv,
      amount: Number(inv.amount).toFixed(2),
    })),
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

export async function getInvoiceById(invoiceId: string, actor: { id: string; role: Role }) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      rental: {
        include: {
          request: {
            include: {
              tenant: { select: { id: true, name: true, email: true, phone: true } },
              room: {
                select: {
                  id: true,
                  roomNumber: true,
                  type: true,
                  monthlyPrice: true,
                  property: {
                    select: { id: true, name: true, address: true, city: true, ownerId: true },
                  },
                },
              },
            },
          },
        },
      },
      paymentProofs: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!invoice) {
    throw AppError.notFound('Tagihan tidak ditemukan');
  }

  const tenantId = invoice.rental.request.tenantId;
  const ownerId = invoice.rental.request.room.property.ownerId;

  if (actor.role === Role.TENANT && tenantId !== actor.id) {
    throw AppError.forbidden('Anda tidak berhak melihat tagihan milik penyewa lain');
  }
  if (actor.role === Role.OWNER && ownerId !== actor.id) {
    throw AppError.forbidden('Anda tidak berhak melihat tagihan kamar milik pemilik lain');
  }

  return {
    ...invoice,
    amount: Number(invoice.amount).toFixed(2),
    rental: {
      ...invoice.rental,
      request: {
        ...invoice.rental.request,
        room: {
          ...invoice.rental.request.room,
          monthlyPrice: Number(invoice.rental.request.room.monthlyPrice).toFixed(2),
        },
      },
    },
  };
}
