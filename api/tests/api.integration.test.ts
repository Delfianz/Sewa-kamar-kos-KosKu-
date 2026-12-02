import { execSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import EmbeddedPostgres from 'embedded-postgres';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const TEST_PORT = 54339;
const TEST_DB_NAME = 'kosku_test';
const TEST_DB_USER = 'postgres';
const TEST_DB_PASSWORD = 'testpassword';

let pg: EmbeddedPostgres;
let pgDir: string;
let uploadDir: string;
let app: ReturnType<typeof import('../src/app').createApp>;
let prisma: typeof import('../src/utils/prisma').prisma;
let generateMonthlyInvoices: typeof import('../src/services/invoice.service').generateMonthlyInvoices;

describe('KosKu API Integration Tests (SRS Ketertelusuran & Rencana Uji)', () => {
  beforeAll(async () => {
    pgDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kosku-pg-'));
    uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kosku-uploads-'));

    pg = new EmbeddedPostgres({
      databaseDir: pgDir,
      user: TEST_DB_USER,
      password: TEST_DB_PASSWORD,
      port: TEST_PORT,
      persistent: false,
      initdbFlags: ['--encoding=UTF8', '--locale=C'],
      onLog: () => {},
      onError: () => {},
    });

    await pg.initialise();
    await pg.start();
    await pg.createDatabase(TEST_DB_NAME);

    const dbUrl = `postgresql://${TEST_DB_USER}:${TEST_DB_PASSWORD}@localhost:${TEST_PORT}/${TEST_DB_NAME}?schema=public`;
    process.env.DATABASE_URL = dbUrl;
    process.env.NODE_ENV = 'test';
    process.env.JWT_ACCESS_SECRET = 'test-secret-key-at-least-32-bytes-long';
    process.env.CORS_ORIGINS = 'http://localhost:3000';
    process.env.UPLOAD_DIR = uploadDir;
    process.env.COOKIE_SECURE = 'false';
    process.env.DISABLE_RATE_LIMIT = 'true';

    // Jalankan migrasi Prisma asli (termasuk CHECK constraint & partial unique index) dan seed
    const apiRoot = path.resolve(__dirname, '..');
    const prismaBin = path.resolve(apiRoot, '../node_modules/.bin/prisma');
    const tsxBin = path.resolve(apiRoot, '../node_modules/.bin/tsx');
    const childEnv = { ...process.env, DATABASE_URL: dbUrl, CHECKPOINT_DISABLE: '1' };

    execSync(`"${prismaBin}" migrate deploy`, {
      cwd: apiRoot,
      env: childEnv,
      stdio: 'pipe',
    });
    execSync(`"${tsxBin}" prisma/seed.ts`, {
      cwd: apiRoot,
      env: childEnv,
      stdio: 'pipe',
    });

    const appMod = await import('../src/app');
    const prismaMod = await import('../src/utils/prisma');
    const invoiceMod = await import('../src/services/invoice.service');
    app = appMod.createApp();
    prisma = prismaMod.prisma;
    generateMonthlyInvoices = invoiceMod.generateMonthlyInvoices;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.$disconnect();
    }
    if (pg) {
      await pg.stop();
    }
    if (pgDir && fs.existsSync(pgDir)) {
      fs.rmSync(pgDir, { recursive: true, force: true });
    }
    if (uploadDir && fs.existsSync(uploadDir)) {
      fs.rmSync(uploadDir, { recursive: true, force: true });
    }
  });

  // Shared state across ordered end-to-end cases
  let owner1PropertyId = '';
  let roomId = '';
  let rentalRequestId = '';
  let invoiceId = '';
  let proofId = '';

  it('TC-01 [Sukses] Registrasi penyewa baru dan login menghasilkan cookie httpOnly (FR-01)', async () => {
    const regRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Calon Penyewa Uji',
        email: 'uji.penyewa@kosku.id',
        phone: '081900001111',
        password: 'Password123!',
        consent: true,
      });

    expect(regRes.status).toBe(201);
    expect(regRes.body.data.role).toBe('TENANT');
    expect(regRes.body.data.passwordHash).toBeUndefined();

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'uji.penyewa@kosku.id', password: 'Password123!' });

    expect(loginRes.status).toBe(200);
    const setCookies = loginRes.headers['set-cookie'] as unknown as string[];
    expect(setCookies.some((c) => c.startsWith('access_token=') && c.includes('HttpOnly'))).toBe(true);
    expect(setCookies.some((c) => c.startsWith('refresh_token=') && c.includes('HttpOnly'))).toBe(true);
  });

  it('TC-02 [Gagal - Duplikat 409] Registrasi dengan email yang sudah terdaftar ditolak 409 (FR-01)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Duplikat Email',
        email: 'uji.penyewa@kosku.id',
        phone: '081900002222',
        password: 'Password123!',
        consent: true,
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_EXISTS');
  });

  it('TC-03 [Gagal - Tanpa Token 401] Akses endpoint terproteksi tanpa cookie token ditolak 401 (NFR-01)', async () => {
    const res = await request(app).get('/api/v1/dashboard');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('TC-04 [Gagal - Validasi 400] Pencarian kamar dengan sort di luar whitelist atau parameter asing ditolak 400 (FR-03)', async () => {
    const badSort = await request(app).get('/api/v1/rooms?sort=roomNumber');
    expect(badSort.status).toBe(400);
    expect(badSort.body.error.code).toBe('VALIDATION_ERROR');

    const badQuery = await request(app).get('/api/v1/rooms?inject=1');
    expect(badQuery.status).toBe(400);
    expect(badQuery.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('TC-05 [Gagal - Peran Salah 403] Penyewa mencoba mengakses GET /users (khusus Admin) atau POST /properties (khusus Pemilik) ditolak 403 (FR-08, FR-02)', async () => {
    const tenantAgent = request.agent(app);
    await tenantAgent
      .post('/api/v1/auth/login')
      .send({ email: 'penyewa1@kosku.id', password: 'KosKu123!' });

    const usersRes = await tenantAgent.get('/api/v1/users');
    expect(usersRes.status).toBe(403);

    const propRes = await tenantAgent.post('/api/v1/properties').send({
      name: 'Kos Ilegal',
      address: 'Jl. Percobaan 1',
      city: 'Bandung',
    });
    expect(propRes.status).toBe(403);
  });

  it('TC-06 [Sukses + Duplikat 409] Pemilik membuat properti & kamar, nomor kamar duplikat ditolak 409 (FR-02)', async () => {
    const owner1Agent = request.agent(app);
    const loginRes = await owner1Agent
      .post('/api/v1/auth/login')
      .send({ email: 'pemilik1@kosku.id', password: 'KosKu123!' });
    expect(loginRes.status).toBe(200);

    const propRes = await owner1Agent.post('/api/v1/properties').send({
      name: 'Kos Flamboyan Uji',
      address: 'Jl. Ganesha No. 10',
      city: 'Bandung',
    });
    expect(propRes.status).toBe(201);
    owner1PropertyId = propRes.body.data.id;

    const roomRes = await owner1Agent.post('/api/v1/rooms').send({
      propertyId: owner1PropertyId,
      roomNumber: 'UJI-01',
      type: 'VIP',
      monthlyPrice: 1600000,
      facilityIds: [],
    });
    expect(roomRes.status).toBe(201);
    roomId = roomRes.body.data.id;

    const dupRoomRes = await owner1Agent.post('/api/v1/rooms').send({
      propertyId: owner1PropertyId,
      roomNumber: 'UJI-01',
      type: 'VIP',
      monthlyPrice: 1600000,
      facilityIds: [],
    });
    expect(dupRoomRes.status).toBe(409);
    expect(dupRoomRes.body.error.code).toBe('DUPLICATE_ROOM_NUMBER');
  });

  it('TC-07 [Gagal - Milik Orang Lain 403] Pemilik lain mencoba mengubah properti dan kamar milik Pemilik 1 ditolak 403 (FR-02, IDOR)', async () => {
    const owner2Agent = request.agent(app);
    await owner2Agent
      .post('/api/v1/auth/login')
      .send({ email: 'pemilik2@kosku.id', password: 'KosKu123!' });

    const patchProp = await owner2Agent
      .patch(`/api/v1/properties/${owner1PropertyId}`)
      .send({ name: 'Diambil Alih' });
    expect(patchProp.status).toBe(403);

    const patchRoom = await owner2Agent
      .patch(`/api/v1/rooms/${roomId}`)
      .send({ monthlyPrice: 500000 });
    expect(patchRoom.status).toBe(403);
  });

  it('TC-08 [Sukses + Duplikat 409 + Validasi 400] Penyewa mengajukan sewa, pengajuan ganda ditolak 409, tanggal lampau ditolak 400 (FR-04)', async () => {
    const tenant1Agent = request.agent(app);
    await tenant1Agent
      .post('/api/v1/auth/login')
      .send({ email: 'penyewa1@kosku.id', password: 'KosKu123!' });

    const badDate = await tenant1Agent.post('/api/v1/rental-requests').send({
      roomId,
      startDate: '2020-01-01',
      months: 3,
    });
    expect(badDate.status).toBe(400);

    const futureDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const reqRes = await tenant1Agent.post('/api/v1/rental-requests').send({
      roomId,
      startDate: futureDate,
      months: 3,
    });
    expect(reqRes.status).toBe(201);
    expect(reqRes.body.data.status).toBe('PENDING');
    rentalRequestId = reqRes.body.data.id;

    const dupReq = await tenant1Agent.post('/api/v1/rental-requests').send({
      roomId,
      startDate: futureDate,
      months: 3,
    });
    expect(dupReq.status).toBe(409);
    expect(dupReq.body.error.code).toBe('DUPLICATE_RENTAL_REQUEST');
  });

  it('TC-09 [Sukses + Konflik 409 + IDOR 403] Pemilik menyetujui pengajuan dalam transaksi, kamar terisi tidak bisa dihapus, penyewa 2 ditolak otomatis & tidak bisa akses tagihan penyewa 1 (FR-05, FR-06)', async () => {
    const tenant2Agent = request.agent(app);
    await tenant2Agent
      .post('/api/v1/auth/login')
      .send({ email: 'penyewa2@kosku.id', password: 'KosKu123!' });

    const futureDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const t2Req = await tenant2Agent.post('/api/v1/rental-requests').send({
      roomId,
      startDate: futureDate,
      months: 2,
    });
    expect(t2Req.status).toBe(201);

    const owner1Agent = request.agent(app);
    await owner1Agent
      .post('/api/v1/auth/login')
      .send({ email: 'pemilik1@kosku.id', password: 'KosKu123!' });

    const approveRes = await owner1Agent
      .patch(`/api/v1/rental-requests/${rentalRequestId}/decision`)
      .send({ decision: 'APPROVE' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.status).toBe('APPROVED');

    // Pastikan pengajuan penyewa 2 otomatis REJECTED
    const t2Check = await tenant2Agent.get('/api/v1/rental-requests');
    const t2Item = t2Check.body.data.find((r: any) => r.id === t2Req.body.data.id);
    expect(t2Item.status).toBe('REJECTED');

    // Kamar terisi tidak dapat dihapus -> 409
    const delRoom = await owner1Agent.delete(`/api/v1/rooms/${roomId}`);
    expect(delRoom.status).toBe(409);

    // Pastikan tagihan otomatis tercipta dan idempoten jika job dijalankan ulang
    const tenant1Agent = request.agent(app);
    await tenant1Agent
      .post('/api/v1/auth/login')
      .send({ email: 'penyewa1@kosku.id', password: 'KosKu123!' });

    const invList = await tenant1Agent.get('/api/v1/invoices');
    expect(invList.status).toBe(200);
    expect(invList.body.data.length).toBeGreaterThanOrEqual(1);
    invoiceId = invList.body.data[0].id;

    // Jalankan billing job lagi untuk tanggal yang sama -> 0 duplikat
    const extraCreated = await generateMonthlyInvoices(new Date(futureDate));
    expect(extraCreated).toBe(0);

    // IDOR: penyewa2 mencoba melihat detail tagihan milik penyewa1 -> 403
    const idorInv = await tenant2Agent.get(`/api/v1/invoices/${invoiceId}`);
    expect(idorInv.status).toBe(403);
  });

  it('TC-10 [Sukses + Validasi Berkas 400 + Lunas 409] Penyewa unggah bukti bayar valid (PDF), berkas palsu ditolak 400, pemilik verifikasi lunas, unggah ulang ditolak 409 (FR-07)', async () => {
    const tenant1Agent = request.agent(app);
    await tenant1Agent
      .post('/api/v1/auth/login')
      .send({ email: 'penyewa1@kosku.id', password: 'KosKu123!' });

    // Berkas palsu berekstensi .pdf namun magic number teks biasa -> ditolak 400
    const badUpload = await tenant1Agent
      .post(`/api/v1/invoices/${invoiceId}/payment-proofs`)
      .attach('file', Buffer.from('bukan pdf asli'), 'palsu.pdf');
    expect(badUpload.status).toBe(400);

    // Berkas PDF asli
    const validUpload = await tenant1Agent
      .post(`/api/v1/invoices/${invoiceId}/payment-proofs`)
      .attach('file', Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n'), 'bukti.pdf');
    expect(validUpload.status).toBe(201);
    proofId = validUpload.body.data.id;

    // Penyewa 2 mencoba mengunduh bukti bayar milik Penyewa 1 -> 403
    const tenant2Agent = request.agent(app);
    await tenant2Agent
      .post('/api/v1/auth/login')
      .send({ email: 'penyewa2@kosku.id', password: 'KosKu123!' });
    const idorDownload = await tenant2Agent.get(`/api/v1/payment-proofs/${proofId}/file`);
    expect(idorDownload.status).toBe(403);

    // Pemilik 1 memverifikasi bukti bayar -> PAID
    const owner1Agent = request.agent(app);
    await owner1Agent
      .post('/api/v1/auth/login')
      .send({ email: 'pemilik1@kosku.id', password: 'KosKu123!' });

    const verifyRes = await owner1Agent
      .patch(`/api/v1/payment-proofs/${proofId}/verification`)
      .send({ decision: 'APPROVE' });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.invoiceStatus).toBe('PAID');

    // Unggah bukti lagi ke tagihan yang sudah lunas -> 409
    const afterPaidUpload = await tenant1Agent
      .post(`/api/v1/invoices/${invoiceId}/payment-proofs`)
      .attach('file', Buffer.from('%PDF-1.4\n%%EOF'), 'ulang.pdf');
    expect(afterPaidUpload.status).toBe(409);
  });

  it('TC-11 [Admin + Akun Nonaktif 403] Admin menonaktifkan akun dan akun nonaktif ditolak login 403 (FR-08)', async () => {
    const adminAgent = request.agent(app);
    await adminAgent
      .post('/api/v1/auth/login')
      .send({ email: 'admin@kosku.id', password: 'KosKu123!' });

    const createOwnerRes = await adminAgent.post('/api/v1/users').send({
      name: 'Pemilik Baru',
      email: 'pemilik.baru@kosku.id',
      phone: '081299998888',
      password: 'Password123!',
      role: 'OWNER',
    });
    expect(createOwnerRes.status).toBe(201);
    const newOwnerId = createOwnerRes.body.data.id;

    const deactivateRes = await adminAgent
      .patch(`/api/v1/users/${newOwnerId}/status`)
      .send({ isActive: false });
    expect(deactivateRes.status).toBe(200);
    expect(deactivateRes.body.data.isActive).toBe(false);

    const inactiveLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'pemilik.baru@kosku.id', password: 'Password123!' });
    expect(inactiveLogin.status).toBe(403);
  });

  it('TC-12 [Keamanan Refresh Token] Rotasi refresh token dan pencabutan seluruh sesi saat token lama dipakai ulang (NFR-01)', async () => {
    const agent = request.agent(app);
    const loginRes = await agent
      .post('/api/v1/auth/login')
      .send({ email: 'uji.penyewa@kosku.id', password: 'Password123!' });
    expect(loginRes.status).toBe(200);

    const initialCookies = loginRes.headers['set-cookie'] as unknown as string[];
    const oldRefreshCookie = initialCookies.find((c) => c.startsWith('refresh_token='))!.split(';')[0];

    // Refresh pertama kali -> sukses (token lama dicabut, token baru diterbitkan)
    const refresh1 = await agent.post('/api/v1/auth/refresh');
    expect(refresh1.status).toBe(200);

    // Token lama dipakai ulang -> 401 TOKEN_REUSED & seluruh sesi dicabut
    const reuseRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', oldRefreshCookie);
    expect(reuseRes.status).toBe(401);
    expect(reuseRes.body.error.code).toBe('TOKEN_REUSED');

    // Token baru dari refresh1 ikut dicabut akibat deteksi token reuse -> 401
    const refresh2 = await agent.post('/api/v1/auth/refresh');
    expect(refresh2.status).toBe(401);
  });
});
