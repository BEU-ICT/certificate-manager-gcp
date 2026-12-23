import { z } from 'zod';

/** The signed-in administrator as seen by the SPA (`GET /api/v1/admin/me`). */
export const AdminMeDto = z
  .object({
    uid: z.string(),
    email: z.string(),
    role: z.literal('admin'),
    features: z
      .object({
        bulkIssuance: z.boolean(),
        publicPdfGeneration: z.boolean(),
      })
      .describe('Feature flags relevant to the admin UI.'),
    emailSending: z
      .object({
        dailyCap: z
          .number()
          .int()
          .describe('E-mails that all configured providers together may send per UTC day.'),
        maxDays: z
          .number()
          .int()
          .describe('Days an e-mail is tried when the daily cap is reached, the first included.'),
      })
      .describe('Limits of e-mail delivery, so the UI can tell how long a large import takes.'),
  })
  .meta({ id: 'AdminMe' });
