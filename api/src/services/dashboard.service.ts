import { InvoiceStatus, RentalStatus, RequestStatus, Role, RoomStatus } from '@prisma/client';
import { prisma } from '../utils/prisma';

export async function getDashboardSummary(actor: { id: string; role: Role }) {
  if (actor.role === Role.TENANT) {
    const [pendingRequests, activeRentals, unpaidInvoices, awaitingInvoices, paidInvoices, recentInvoices] =
      await Promise.all([
        prisma.rentalRequest.count({ where: { tenantId: actor.id, status: RequestStatus.PENDING } }),
        prisma.rental.count({ where: { request: { tenantId: actor.id }, status: RentalStatus.ACTIVE } }),
        prisma.invoice.count({
          where: { rental: { request: { tenantId: actor.id } }, status: InvoiceStatus.UNPAID },
        }),
        prisma.invoice.count({
          where: {
            rental: { request: { tenantId: actor.id } },
            status: InvoiceStatus.AWAITING_VERIFICATION,
          },
        }),
        prisma.invoice.count({
          where: { rental: { request: { tenantId: actor.id } }, status: InvoiceStatus.PAID },
        }),
        prisma.invoice.findMany({
          where: { rental: { request: { tenantId: actor.id } } },
          orderBy: { dueDate: 'asc' },
          take: 5,
          include: {
            rental: {
              include: {
                request: {
                  include: {
                    room: { include: { property: { select: { name: true } } } },
                  },
                },
              },
            },
          },
        }),
      ]);

    return {
      role: Role.TENANT,
      stats: {
        pendingRequests,
        activeRentals,
        unpaidInvoices,
        awaitingInvoices,
        paidInvoices,
      },
      recentInvoices: recentInvoices.map((inv) => ({
        id: inv.id,
        period: inv.period,
        dueDate: inv.dueDate,
        amount: Number(inv.amount).toFixed(2),
        status: inv.status,
        roomNumber: inv.rental.request.room.roomNumber,
        propertyName: inv.rental.request.room.property.name,
      })),
    };
  }

  if (actor.role === Role.OWNER) {
    const [totalProperties, availableRooms, occupiedRooms, pendingRequests, awaitingVerifications, paidTotal] =
      await Promise.all([
        prisma.property.count({ where: { ownerId: actor.id } }),
        prisma.room.count({ where: { property: { ownerId: actor.id }, status: RoomStatus.AVAILABLE } }),
        prisma.room.count({ where: { property: { ownerId: actor.id }, status: RoomStatus.OCCUPIED } }),
        prisma.rentalRequest.count({
          where: { room: { property: { ownerId: actor.id } }, status: RequestStatus.PENDING },
        }),
        prisma.invoice.count({
          where: {
            rental: { request: { room: { property: { ownerId: actor.id } } } },
            status: InvoiceStatus.AWAITING_VERIFICATION,
          },
        }),
        prisma.invoice.aggregate({
          where: {
            rental: { request: { room: { property: { ownerId: actor.id } } } },
            status: InvoiceStatus.PAID,
          },
          _sum: { amount: true },
        }),
      ]);

    return {
      role: Role.OWNER,
      stats: {
        totalProperties,
        availableRooms,
        occupiedRooms,
        pendingRequests,
        awaitingVerifications,
        totalPaidRevenue: Number(paidTotal._sum.amount ?? 0).toFixed(2),
      },
    };
  }

  // ADMIN
  const [totalUsers, totalOwners, totalTenants, totalProperties, totalRooms, totalPendingRequests, totalInvoices] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: Role.OWNER } }),
      prisma.user.count({ where: { role: Role.TENANT } }),
      prisma.property.count(),
      prisma.room.count(),
      prisma.rentalRequest.count({ where: { status: RequestStatus.PENDING } }),
      prisma.invoice.count(),
    ]);

  return {
    role: Role.ADMIN,
    stats: {
      totalUsers,
      totalOwners,
      totalTenants,
      totalProperties,
      totalRooms,
      totalPendingRequests,
      totalInvoices,
    },
  };
}
