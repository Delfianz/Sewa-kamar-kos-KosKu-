import { describe, expect, it } from 'vitest';
import { addMonthsUtc } from '../src/services/rentalRequest.service';
import { detectFileTypeFromBuffer } from '../src/utils/fileValidation';
import { buildPaginationMeta } from '../src/utils/pagination';
import { createRentalRequestBodySchema, decideRentalRequestBodySchema } from '../src/schemas/rentalRequest.schema';
import { listRoomsQuerySchema } from '../src/schemas/room.schema';

describe('Unit Tests - Utils & Schemas', () => {
  it('detects valid JPEG, PNG, and PDF magic numbers and rejects disguised EXE/text', () => {
    expect(detectFileTypeFromBuffer(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0]))).toEqual({
      mimeType: 'image/jpeg',
      extension: '.jpg',
    });

    expect(
      detectFileTypeFromBuffer(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00])),
    ).toEqual({
      mimeType: 'image/png',
      extension: '.png',
    });

    expect(detectFileTypeFromBuffer(Buffer.from('%PDF-1.4\n...'))).toEqual({
      mimeType: 'application/pdf',
      extension: '.pdf',
    });

    // Executable MZ header disguised
    expect(detectFileTypeFromBuffer(Buffer.from('MZ\x90\x00\x03\x00\x00\x00'))).toBeNull();
  });

  it('computes pagination metadata correctly', () => {
    expect(buildPaginationMeta(1, 10, 42)).toEqual({
      page: 1,
      limit: 10,
      total: 42,
      totalPages: 5,
    });
    expect(buildPaginationMeta(1, 10, 0)).toEqual({
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
    });
  });

  it('adds months in UTC clamping end of month properly', () => {
    const start = new Date(Date.UTC(2026, 0, 31)); // 31 Jan
    const next = addMonthsUtc(start, 1);
    expect(next.toISOString().slice(0, 10)).toBe('2026-02-28');
  });

  it('rejects unknown query params and invalid sort column on listRoomsQuerySchema', () => {
    expect(() =>
      listRoomsQuerySchema.parse({ sort: 'roomNumber' }),
    ).toThrow();

    expect(() =>
      listRoomsQuerySchema.parse({ unknownParam: 'abc' }),
    ).toThrow();

    expect(() =>
      listRoomsQuerySchema.parse({ minPrice: 2000000, maxPrice: 1000000 }),
    ).toThrow();
  });

  it('enforces reason when rejecting rental request and months 1..12', () => {
    expect(() =>
      decideRentalRequestBodySchema.parse({ decision: 'REJECT' }),
    ).toThrow();

    expect(() =>
      createRentalRequestBodySchema.parse({
        roomId: '550e8400-e29b-41d4-a716-446655440000',
        startDate: '2099-01-01',
        months: 13,
      }),
    ).toThrow();
  });
});
