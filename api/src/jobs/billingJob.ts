import cron from 'node-cron';
import { generateMonthlyInvoices } from '../services/invoice.service';
import { logErrorEvent, logSecurityEvent } from '../utils/logger';

export function startBillingJob() {
  // Jalankan setiap hari pukul 00:05 WIB untuk menerbitkan tagihan jatuh tempo secara idempoten
  return cron.schedule(
    '5 0 * * *',
    async () => {
      try {
        const createdCount = await generateMonthlyInvoices(new Date());
        logSecurityEvent({
          event: 'BILLING_JOB_COMPLETED',
          detail: `created=${createdCount}`,
        });
      } catch (err) {
        logErrorEvent('BILLING_JOB_FAILED', err instanceof Error ? err.message : 'Unknown error');
      }
    },
    { timezone: 'Asia/Jakarta' },
  );
}
