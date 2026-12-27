import { prisma } from './prisma.js';
import { sendExpirationLifecycleEmail, type ExpirationEmailStage } from './email.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Kiểm tra tài khoản hết hạn và xử lý theo đúng 3 mốc (mỗi mốc gửi tối đa 1 lần):
 * - Lúc hết hạn (0 - <5 ngày): ngừng kích hoạt quyền & gửi email cảnh báo hết hạn
 * - Sau 5 ngày hết hạn (5 - <7 ngày): gửi email cảnh báo khẩn
 * - Từ 7 ngày trở lên: giữ tài khoản ở trạng thái ngừng kích hoạt, không xóa dữ liệu
 */
export async function processAccountExpirations(): Promise<{
  sentCount: number;
  disabledCount: number;
}> {
  const now = new Date();
  const users = await prisma.user.findMany({
    where: {
      role: { not: 'ADMIN' },
      isLifetime: false,
      subscriptionExpiresAt: {
        not: null,
        lte: now,
      },
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      subscriptionExpiresAt: true,
    },
  });

  let sentCount = 0;
  let disabledCount = 0;

  for (const u of users) {
    if (!u.subscriptionExpiresAt) continue;

    const expiresAt = new Date(u.subscriptionExpiresAt);
    const expiredDays = (now.getTime() - expiresAt.getTime()) / MS_PER_DAY;
    if (expiredDays < 0) continue;

    const expiresStamp = expiresAt.getTime();

    if (u.role !== 'DISABLED') {
      await prisma.user
        .update({
          where: { id: u.id },
          data: { role: 'DISABLED' },
        })
        .catch((e: any) =>
          console.error(`[ExpirationJob] Lỗi cập nhật DISABLED cho user ${u.email}:`, e.message)
        );
    }
    disabledCount++;

    const stage: ExpirationEmailStage = expiredDays >= 5 ? 'expired_5d' : 'expired_0d';
    const trackKey = `warn_email_${u.id}_${expiresStamp}_${stage}`;
    const existingTrack = await prisma.setting.findUnique({ where: { key: trackKey } });

    if (!existingTrack) {
      const sent = await sendExpirationLifecycleEmail(u, stage, expiresAt);
      if (sent) {
        await prisma.setting.create({
          data: { key: trackKey, value: new Date().toISOString() },
        });
        sentCount++;
        console.log(`[ExpirationJob] Đã gửi email ${stage} (1 lần) cho ${u.email}`);
      }
    }
  }

  return { sentCount, disabledCount };
}
