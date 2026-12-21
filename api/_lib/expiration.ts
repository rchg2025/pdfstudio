import { prisma } from './prisma.js';
import { sendExpirationLifecycleEmail, type ExpirationEmailStage } from './email.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Xóa toàn bộ dữ liệu liên quan và tài khoản người dùng khi đã quá hạn 7 ngày
 */
async function deleteUserAndRelatedData(userId: string) {
  await prisma.$transaction([
    prisma.urls.deleteMany({ where: { user_id: userId } }),
    prisma.quizPackage.deleteMany({ where: { userId } }),
    prisma.syllabusSubject.deleteMany({ where: { userId } }),
    prisma.attendanceSession.deleteMany({ where: { userId } }),
    prisma.leaderboardGroup.deleteMany({ where: { userId } }),
    prisma.liveBattleRoom.deleteMany({ where: { userId } }),
    prisma.pdfChatSession.deleteMany({ where: { userId } }),
    prisma.practiceAssignment.deleteMany({ where: { userId } }),
    prisma.setting.deleteMany({ where: { key: { startsWith: `warn_email_${userId}_` } } }),
    prisma.user.delete({ where: { id: userId } }),
  ]);
}

/**
 * Kiểm tra tài khoản hết hạn và xử lý theo đúng 3 mốc (mỗi mốc gửi tối đa 1 lần):
 * - Lúc hết hạn (0 - <5 ngày): khóa quyền + gửi email cảnh báo hết hạn & cảnh báo xóa sau 7 ngày
 * - Sau 5 ngày hết hạn (5 - <7 ngày): gửi email cảnh báo khẩn còn 2 ngày trước khi xóa
 * - Sau 7 ngày hết hạn (>= 7 ngày): gửi email thông báo xóa vĩnh viễn + xóa tài khoản & dữ liệu liên quan
 */
export async function processAccountExpirations(): Promise<{
  sentCount: number;
  deletedCount: number;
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
  let deletedCount = 0;

  for (const u of users) {
    if (!u.subscriptionExpiresAt) continue;

    const expiresAt = new Date(u.subscriptionExpiresAt);
    const expiredDays = (now.getTime() - expiresAt.getTime()) / MS_PER_DAY;
    if (expiredDays < 0) continue;

    const expiresStamp = expiresAt.getTime();

    if (expiredDays >= 7) {
      const sent = await sendExpirationLifecycleEmail(u, 'deleted_7d', expiresAt);
      if (sent) sentCount++;

      await deleteUserAndRelatedData(u.id);
      deletedCount++;
      console.log(`[ExpirationJob] Đã gửi thông báo và xóa vĩnh viễn tài khoản quá hạn 7 ngày: ${u.email}`);
      continue;
    }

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

  return { sentCount, deletedCount };
}
