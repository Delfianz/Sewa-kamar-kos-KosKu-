import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { InvoiceStatus, ProofStatus, Role } from '@prisma/client';
import { AppError } from '../utils/AppError';
import {
  detectFileTypeFromBuffer,
  ensureUploadDirs,
  getProofsUploadDir,
  safeDeleteFile,
} from '../utils/fileValidation';
import { logSecurityEvent } from '../utils/logger';
import { prisma } from '../utils/prisma';

export async function uploadPaymentProof(
  invoiceId: string,
  tenantId: string,
  file: Express.Multer.File | undefined,
) {
  if (!file) {
    throw AppError.badRequest('Berkas bukti bayar wajib diunggah', [
      { path: 'file', message: 'Berkas bukti bayar wajib diunggah' },
    ]);
  }

  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      rental: {
        include: {
          request: true,
        },
      },
    },
  });

  if (!invoice) {
    throw AppError.notFound('Tagihan tidak ditemukan');
  }

  if (invoice.rental.request.tenantId !== tenantId) {
    throw AppError.forbidden('Anda tidak berhak mengunggah bukti bayar untuk tagihan milik penyewa lain');
  }

  if (invoice.status === InvoiceStatus.PAID) {
    throw AppError.conflict('Tagihan yang sudah lunas tidak dapat menerima bukti bayar baru', 'INVOICE_ALREADY_PAID');
  }

  const detected = detectFileTypeFromBuffer(file.buffer);
  if (!detected) {
    throw AppError.badRequest('Format berkas tidak valid. Hanya JPG, PNG, atau PDF yang diperbolehkan.', [
      { path: 'file', message: 'Hanya berkas JPG, PNG, atau PDF asli yang diizinkan' },
    ]);
  }

  if (file.size > 5 * 1024 * 1024) {
    throw AppError.badRequest('Ukuran berkas maksimal 5 MB', [
      { path: 'file', message: 'Ukuran berkas melebihi 5 MB' },
    ]);
  }

  ensureUploadDirs();
  const filename = `${crypto.randomUUID()}${detected.extension}`;
  const absolutePath = path.join(getProofsUploadDir(), filename);

  fs.writeFileSync(absolutePath, file.buffer);

  try {
    return await prisma.$transaction(async (tx) => {
      const proof = await tx.paymentProof.create({
        data: {
          invoiceId: invoice.id,
          filePath: filename,
          mimeType: detected.mimeType,
          sizeBytes: file.size,
          status: ProofStatus.PENDING,
        },
      });

      await tx.invoice.update({
        where: { id: invoice.id },
        data: { status: InvoiceStatus.AWAITING_VERIFICATION },
      });

      return proof;
    });
  } catch (err) {
    safeDeleteFile(absolutePath);
    throw err;
  }
}

export async function verifyPaymentProof(
  proofId: string,
  ownerId: string,
  input: { decision: 'APPROVE' | 'REJECT'; reason?: string },
) {
  const proof = await prisma.paymentProof.findUnique({
    where: { id: proofId },
    include: {
      invoice: {
        include: {
          rental: {
            include: {
              request: {
                include: {
                  room: { include: { property: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!proof) {
    throw AppError.notFound('Bukti pembayaran tidak ditemukan');
  }

  if (proof.invoice.rental.request.room.property.ownerId !== ownerId) {
    throw AppError.forbidden('Anda tidak berhak memverifikasi bukti pembayaran kamar milik pemilik lain');
  }

  if (proof.status !== ProofStatus.PENDING) {
    throw AppError.conflict('Bukti pembayaran ini sudah diverifikasi sebelumnya', 'PROOF_ALREADY_VERIFIED');
  }

  const now = new Date();
  const result = await prisma.$transaction(async (tx) => {
    if (input.decision === 'APPROVE') {
      const updatedProof = await tx.paymentProof.update({
        where: { id: proofId },
        data: {
          status: ProofStatus.APPROVED,
          verifiedBy: ownerId,
          verifiedAt: now,
        },
      });

      const updatedInvoice = await tx.invoice.update({
        where: { id: proof.invoiceId },
        data: {
          status: InvoiceStatus.PAID,
          paidAt: now,
        },
      });

      return { proof: updatedProof, invoiceStatus: updatedInvoice.status };
    } else {
      const updatedProof = await tx.paymentProof.update({
        where: { id: proofId },
        data: {
          status: ProofStatus.REJECTED,
          rejectReason: input.reason!,
          verifiedBy: ownerId,
          verifiedAt: now,
        },
      });

      const updatedInvoice = await tx.invoice.update({
        where: { id: proof.invoiceId },
        data: {
          status: InvoiceStatus.UNPAID,
        },
      });

      return { proof: updatedProof, invoiceStatus: updatedInvoice.status };
    }
  });

  logSecurityEvent({
    event: 'PAYMENT_VERIFIED',
    userId: ownerId,
    role: Role.OWNER,
    statusCode: 200,
    detail: `${input.decision}:${proofId}`,
  });

  return result;
}

export async function getPaymentProofFileInfo(proofId: string, actor: { id: string; role: Role }) {
  const proof = await prisma.paymentProof.findUnique({
    where: { id: proofId },
    include: {
      invoice: {
        include: {
          rental: {
            include: {
              request: {
                include: {
                  room: { include: { property: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!proof) {
    throw AppError.notFound('Bukti pembayaran tidak ditemukan');
  }

  const tenantId = proof.invoice.rental.request.tenantId;
  const ownerId = proof.invoice.rental.request.room.property.ownerId;

  if (actor.role === Role.TENANT && tenantId !== actor.id) {
    throw AppError.forbidden('Anda tidak berhak mengunduh bukti bayar milik penyewa lain');
  }
  if (actor.role === Role.OWNER && ownerId !== actor.id) {
    throw AppError.forbidden('Anda tidak berhak mengunduh bukti bayar kamar milik pemilik lain');
  }

  const proofsDir = getProofsUploadDir();
  const safeName = path.basename(proof.filePath);
  const absolutePath = path.resolve(proofsDir, safeName);

  if (!absolutePath.startsWith(proofsDir + path.sep) || !fs.existsSync(absolutePath)) {
    throw AppError.notFound('Berkas bukti pembayaran tidak ditemukan di penyimpanan');
  }

  return {
    absolutePath,
    mimeType: proof.mimeType,
    fileName: safeName,
  };
}
