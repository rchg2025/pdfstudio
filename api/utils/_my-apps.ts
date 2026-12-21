import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAuth } from '../_lib/auth.js';
import { prisma } from '../_lib/prisma.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const user = requireAuth(req);
    const userId = user.userId;

    // 1. TỔNG QUAN DỮ LIỆU CÁ NHÂN
    if (req.method === 'GET' && req.query?.overview === '1') {
      const [
        framesCount,
        userQuizzes,
        syllabusesCount,
        userAttendance,
        userLeaderboards,
        battlesCount,
        pdfChatsCount,
        urlsCount,
        userPractices
      ] = await Promise.all([
        prisma.frame.count({ where: { userId } }),
        prisma.quizPackage.findMany({ where: { userId }, select: { id: true } }),
        prisma.syllabusSubject.count({ where: { userId } }),
        prisma.attendanceSession.findMany({
          where: { userId },
          select: { _count: { select: { records: true } } }
        }),
        prisma.leaderboardGroup.findMany({
          where: { userId },
          select: { _count: { select: { students: true } } }
        }),
        prisma.liveBattleRoom.count({ where: { userId } }),
        prisma.pdfChatSession.count({ where: { userId } }),
        prisma.urls.count({ where: { user_id: userId } }),
        prisma.practiceAssignment.findMany({
          where: { userId },
          select: { _count: { select: { submissions: true } } }
        })
      ]);

      const quizIds = userQuizzes.map(q => q.id);
      const quizSubmissionsCount = quizIds.length > 0
        ? await prisma.quizSubmission.count({ where: { quizId: { in: quizIds } } })
        : 0;

      const attendanceRecordsCount = userAttendance.reduce((sum, s) => sum + s._count.records, 0);
      const studentsCount = userLeaderboards.reduce((sum, g) => sum + g._count.students, 0);
      const practiceSubmissionsCount = userPractices.reduce((sum, p) => sum + p._count.submissions, 0);

      return res.status(200).json({
        framesCount,
        quizzesCount: userQuizzes.length,
        quizSubmissionsCount,
        syllabusesCount,
        attendanceCount: userAttendance.length,
        attendanceRecordsCount,
        leaderboardsCount: userLeaderboards.length,
        studentsCount,
        battlesCount,
        pdfChatsCount,
        urlsCount,
        practicesCount: userPractices.length,
        practiceSubmissionsCount
      });
    }

    const app = (req.query?.app as string) || (req.body?.app as string);
    if (!app) {
      return res.status(400).json({ message: 'Thiếu tham số app' });
    }

    // 2. LẤY DANH SÁCH DỮ LIỆU TỪNG ỨNG DỤNG CỦA CHÍNH USER
    if (req.method === 'GET') {
      if (app === 'quizzes') {
        const rows = await prisma.$queryRaw<any[]>`
          SELECT id, title, subject, code, "isOpen", "createdAt",
                 COALESCE(jsonb_array_length(questions::jsonb), 0)::int AS "questionCount"
          FROM "QuizPackage"
          WHERE "userId" = ${userId}
          ORDER BY "createdAt" DESC
        `;
        const quizIds = rows.map(r => r.id);
        const subCounts = quizIds.length > 0
          ? await prisma.quizSubmission.groupBy({
              by: ['quizId'],
              where: { quizId: { in: quizIds } },
              _count: { id: true }
            })
          : [];
        const countMap = new Map(subCounts.map(s => [s.quizId, s._count.id]));
        return res.status(200).json(rows.map(r => ({
          ...r,
          submissionCount: countMap.get(r.id) || 0
        })));
      }

      if (app === 'syllabuses') {
        const rows = await prisma.$queryRaw<any[]>`
          SELECT id, name, "schoolName", "departmentName", "sourceType", "createdAt",
                 COALESCE(jsonb_array_length(tree::jsonb), 0)::int AS "chapterCount"
          FROM "SyllabusSubject"
          WHERE "userId" = ${userId}
          ORDER BY "createdAt" DESC
        `;
        return res.status(200).json(rows);
      }

      if (app === 'attendance') {
        const rows = await prisma.attendanceSession.findMany({
          where: { userId },
          include: { _count: { select: { records: true } } },
          orderBy: { createdAt: 'desc' }
        });
        return res.status(200).json(rows.map(r => ({
          id: r.id,
          title: r.title,
          className: r.className,
          code: r.code,
          isOpen: r.isOpen,
          recordCount: r._count.records,
          createdAt: r.createdAt
        })));
      }

      if (app === 'leaderboards') {
        const rows = await prisma.leaderboardGroup.findMany({
          where: { userId },
          include: { _count: { select: { students: true } } },
          orderBy: { createdAt: 'desc' }
        });
        return res.status(200).json(rows.map(r => ({
          id: r.id,
          name: r.name,
          className: r.className,
          description: r.description,
          studentCount: r._count.students,
          createdAt: r.createdAt
        })));
      }

      if (app === 'battles') {
        const rows = await prisma.$queryRaw<any[]>`
          SELECT r.id, r.title, r."pinCode", r.status, r."createdAt",
                 COALESCE(jsonb_array_length(r.questions::jsonb), 0)::int AS "questionCount",
                 (SELECT COUNT(*)::int FROM "LiveBattlePlayer" p WHERE p."roomId" = r.id) AS "playerCount"
          FROM "LiveBattleRoom" r
          WHERE r."userId" = ${userId}
          ORDER BY r."createdAt" DESC
        `;
        return res.status(200).json(rows);
      }

      if (app === 'pdfchats') {
        const rows = await prisma.$queryRaw<any[]>`
          SELECT id, "fileName", "fileSize", "pageCount", "createdAt",
                 COALESCE(jsonb_array_length(messages::jsonb), 0)::int AS "messageCount"
          FROM "PdfChatSession"
          WHERE "userId" = ${userId}
          ORDER BY "createdAt" DESC
        `;
        return res.status(200).json(rows);
      }

      if (app === 'urls') {
        const rows = await prisma.urls.findMany({
          where: { user_id: userId },
          orderBy: { created_at: 'desc' }
        });
        return res.status(200).json(rows);
      }

      if (app === 'practices') {
        const rows = await prisma.practiceAssignment.findMany({
          where: { userId },
          include: { _count: { select: { submissions: true } } },
          orderBy: { createdAt: 'desc' }
        });
        return res.status(200).json(rows.map(r => ({
          id: r.id,
          title: r.title,
          code: r.shareCode,
          className: r.className,
          isOpen: r.isOpen,
          submissionCount: r._count.submissions,
          createdAt: r.createdAt
        })));
      }

      return res.status(400).json({ message: 'Ứng dụng không hợp lệ' });
    }

    // 3. BẬT / TẮT TRẠNG THÁI (CHỈ BẢN GHI CỦA CHÍNH USER)
    if (req.method === 'PATCH') {
      const { id, isOpen } = req.body || {};
      if (!id || typeof isOpen !== 'boolean') {
        return res.status(400).json({ message: 'Thiếu ID hoặc trạng thái' });
      }

      if (app === 'quizzes') {
        const existing = await prisma.quizPackage.findUnique({ where: { id }, select: { userId: true } });
        if (!existing || existing.userId !== userId) return res.status(403).json({ message: 'Không có quyền thao tác' });
        const updated = await prisma.quizPackage.update({ where: { id }, data: { isOpen } });
        return res.status(200).json(updated);
      }

      if (app === 'attendance') {
        const existing = await prisma.attendanceSession.findUnique({ where: { id }, select: { userId: true } });
        if (!existing || existing.userId !== userId) return res.status(403).json({ message: 'Không có quyền thao tác' });
        const updated = await prisma.attendanceSession.update({ where: { id }, data: { isOpen } });
        return res.status(200).json(updated);
      }

      if (app === 'urls') {
        const numId = parseInt(id, 10);
        const existing = await prisma.urls.findUnique({ where: { id: numId }, select: { user_id: true } });
        if (!existing || existing.user_id !== userId) return res.status(403).json({ message: 'Không có quyền thao tác' });
        const updated = await prisma.urls.update({ where: { id: numId }, data: { is_active: isOpen } });
        return res.status(200).json(updated);
      }

      if (app === 'practices') {
        const existing = await prisma.practiceAssignment.findUnique({ where: { id }, select: { userId: true } });
        if (!existing || existing.userId !== userId) return res.status(403).json({ message: 'Không có quyền thao tác' });
        const updated = await prisma.practiceAssignment.update({ where: { id }, data: { isOpen } });
        return res.status(200).json(updated);
      }

      return res.status(400).json({ message: 'Ứng dụng không hỗ trợ cập nhật trạng thái' });
    }

    // 4. XÓA BẢN GHI CỦA CHÍNH USER
    if (req.method === 'DELETE') {
      const id = (req.query?.id as string) || (req.body?.id as string);
      if (!id) return res.status(400).json({ message: 'Thiếu ID cần xóa' });

      if (app === 'quizzes') {
        const existing = await prisma.quizPackage.findUnique({ where: { id }, select: { userId: true } });
        if (!existing || existing.userId !== userId) return res.status(403).json({ message: 'Không có quyền xóa' });
        await prisma.quizSubmission.deleteMany({ where: { quizId: id } });
        await prisma.quizPackage.delete({ where: { id } });
        return res.status(200).json({ message: 'Đã xóa bộ đề thi và bài nộp liên quan' });
      }

      if (app === 'syllabuses') {
        const existing = await prisma.syllabusSubject.findUnique({ where: { id }, select: { userId: true } });
        if (!existing || existing.userId !== userId) return res.status(403).json({ message: 'Không có quyền xóa' });
        await prisma.syllabusSubject.delete({ where: { id } });
        return res.status(200).json({ message: 'Đã xóa đề cương học phần' });
      }

      if (app === 'attendance') {
        const existing = await prisma.attendanceSession.findUnique({ where: { id }, select: { userId: true } });
        if (!existing || existing.userId !== userId) return res.status(403).json({ message: 'Không có quyền xóa' });
        await prisma.attendanceSession.delete({ where: { id } });
        return res.status(200).json({ message: 'Đã xóa phiên điểm danh' });
      }

      if (app === 'leaderboards') {
        const existing = await prisma.leaderboardGroup.findUnique({ where: { id }, select: { userId: true } });
        if (!existing || existing.userId !== userId) return res.status(403).json({ message: 'Không có quyền xóa' });
        await prisma.leaderboardGroup.delete({ where: { id } });
        return res.status(200).json({ message: 'Đã xóa bảng vinh danh' });
      }

      if (app === 'battles') {
        const existing = await prisma.liveBattleRoom.findUnique({ where: { id }, select: { userId: true } });
        if (!existing || existing.userId !== userId) return res.status(403).json({ message: 'Không có quyền xóa' });
        await prisma.liveBattleRoom.delete({ where: { id } });
        return res.status(200).json({ message: 'Đã xóa phòng đấu trường' });
      }

      if (app === 'pdfchats') {
        const existing = await prisma.pdfChatSession.findUnique({ where: { id }, select: { userId: true } });
        if (!existing || existing.userId !== userId) return res.status(403).json({ message: 'Không có quyền xóa' });
        await prisma.pdfChatSession.delete({ where: { id } });
        return res.status(200).json({ message: 'Đã xóa phiên hỏi đáp PDF' });
      }

      if (app === 'urls') {
        const numId = parseInt(id, 10);
        const existing = await prisma.urls.findUnique({ where: { id: numId }, select: { user_id: true } });
        if (!existing || existing.user_id !== userId) return res.status(403).json({ message: 'Không có quyền xóa' });
        await prisma.urls.delete({ where: { id: numId } });
        return res.status(200).json({ message: 'Đã xóa link rút gọn' });
      }

      if (app === 'practices') {
        const existing = await prisma.practiceAssignment.findUnique({ where: { id }, select: { userId: true } });
        if (!existing || existing.userId !== userId) return res.status(403).json({ message: 'Không có quyền xóa' });
        await prisma.practiceAssignment.delete({ where: { id } });
        return res.status(200).json({ message: 'Đã xóa đợt nộp bài thực hành' });
      }

      return res.status(400).json({ message: 'Ứng dụng không hợp lệ' });
    }

    return res.status(405).json({ message: 'Method not allowed' });
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return res.status(401).json({ message: 'Vui lòng đăng nhập' });
    }
    console.error('My Apps API Error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ: ' + error.message });
  }
}
