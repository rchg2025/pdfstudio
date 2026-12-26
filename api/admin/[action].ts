import type { VercelRequest, VercelResponse } from '@vercel/node';
import bcrypt from 'bcryptjs';
import { requireAdmin } from '../_lib/auth.js';
import { google } from 'googleapis';
import nodemailer from 'nodemailer';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    requireAdmin(req);
    const action = req.query?.action || (req as any).params?.action;
    
    if (!action || typeof action !== 'string') {
      return res.status(404).json({ message: 'Action not found' });
    }

    const { prisma } = await import('../_lib/prisma.js');

    // -------------------------------------------------------------
    // USERS
    // -------------------------------------------------------------
    if (action === 'users') {
      if (req.method === 'GET') {
        const users = await prisma.user.findMany({
          select: { 
            id: true, 
            email: true, 
            name: true, 
            role: true, 
            createdAt: true,
            subscriptionPlan: true,
            subscriptionExpiresAt: true,
            isLifetime: true
          },
          orderBy: { createdAt: 'desc' }
        });
        return res.status(200).json(users);
      }
      if (req.method === 'DELETE') {
        const { id } = req.query;
        if (!id || typeof id !== 'string') return res.status(400).json({ message: 'Invalid ID' });
        await prisma.user.delete({ where: { id } });
        return res.status(200).json({ message: 'User deleted' });
      }
      if (req.method === 'POST') {
        const { email, password, name, role, subscriptionPlan, subscriptionExpiresAt, isLifetime } = req.body;
        if (!email || !password) return res.status(400).json({ message: 'Email and password required' });
        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) return res.status(400).json({ message: 'Email đã tồn tại' });
        const hashedPassword = await bcrypt.hash(password, 10);
        
        let subExp = subscriptionExpiresAt ? new Date(subscriptionExpiresAt) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        const user = await prisma.user.create({
          data: { 
            email, 
            passwordHash: hashedPassword, 
            name, 
            role: role || 'USER',
            subscriptionPlan: subscriptionPlan || 'TRIAL_30D',
            subscriptionExpiresAt: isLifetime ? null : subExp,
            isLifetime: !!isLifetime
          },
          select: { 
            id: true, 
            email: true, 
            name: true, 
            role: true, 
            createdAt: true,
            subscriptionPlan: true,
            subscriptionExpiresAt: true,
            isLifetime: true
          }
        });
        return res.status(201).json(user);
      }
      if (req.method === 'PUT') {
        const { id, email, password, name, role, subscriptionPlan, subscriptionExpiresAt, isLifetime, extendDays } = req.body;
        if (!id) return res.status(400).json({ message: 'Invalid ID' });
        
        const existingUser = await prisma.user.findUnique({ where: { id } });
        if (!existingUser) return res.status(404).json({ message: 'Không tìm thấy người dùng' });

        const dataToUpdate: any = {};
        if (email !== undefined) dataToUpdate.email = email;
        if (name !== undefined) dataToUpdate.name = name;
        if (role !== undefined) dataToUpdate.role = role;
        if (subscriptionPlan !== undefined) dataToUpdate.subscriptionPlan = subscriptionPlan;
        if (isLifetime !== undefined) dataToUpdate.isLifetime = !!isLifetime;
        
        if (password) {
          dataToUpdate.passwordHash = await bcrypt.hash(password, 10);
        }

        if (extendDays !== undefined && Number(extendDays) > 0) {
          const baseDate = (existingUser.subscriptionExpiresAt && new Date(existingUser.subscriptionExpiresAt) > new Date())
            ? new Date(existingUser.subscriptionExpiresAt)
            : new Date();
          dataToUpdate.subscriptionExpiresAt = new Date(baseDate.getTime() + Number(extendDays) * 24 * 60 * 60 * 1000);
          dataToUpdate.isLifetime = false;
          dataToUpdate.role = 'USER';
        } else if (subscriptionExpiresAt !== undefined) {
          dataToUpdate.subscriptionExpiresAt = subscriptionExpiresAt ? new Date(subscriptionExpiresAt) : null;
          if (subscriptionExpiresAt && new Date(subscriptionExpiresAt).getTime() > Date.now()) {
            dataToUpdate.role = 'USER';
          }
        }

        const user = await prisma.user.update({
          where: { id },
          data: dataToUpdate,
          select: { 
            id: true, 
            email: true, 
            name: true, 
            role: true, 
            createdAt: true,
            subscriptionPlan: true,
            subscriptionExpiresAt: true,
            isLifetime: true
          }
        });

        if (extendDays !== undefined && Number(extendDays) > 0) {
          (async () => {
            try {
              const { sendSubscriptionSuccessEmail } = await import('../_lib/email.js');
              await sendSubscriptionSuccessEmail(user, `Gia hạn ${extendDays} ngày`, user.subscriptionExpiresAt, user.isLifetime);
            } catch (err: any) {
              console.error('Lỗi gửi email gia hạn thủ công:', err.message);
            }
          })();
        }

        return res.status(200).json(user);
      }
    }

    // -------------------------------------------------------------
    // FRAMES
    // -------------------------------------------------------------
    if (action === 'frames') {
      if (req.method === 'GET') {
        const frames = await prisma.frame.findMany({
          include: { user: { select: { name: true, email: true } } },
          orderBy: { createdAt: 'desc' }
        });
        return res.status(200).json(frames);
      }
      if (req.method === 'DELETE') {
        const { id } = req.query;
        if (!id || typeof id !== 'string') return res.status(400).json({ message: 'Invalid ID' });
        await prisma.frame.delete({ where: { id } });
        return res.status(200).json({ message: 'Frame deleted' });
      }
      if (req.method === 'PUT') {
        const { id, title, slug, imageUrl } = req.body;
        if (!id) return res.status(400).json({ message: 'Invalid ID' });
        const updated = await prisma.frame.update({
          where: { id },
          data: { title, slug, imageUrl }
        });
        return res.status(200).json(updated);
      }
    }

    // -------------------------------------------------------------
    // SETTINGS
    // -------------------------------------------------------------
    if (action === 'settings') {
      if (req.method === 'GET') {
        const settings = await prisma.setting.findMany();
        return res.status(200).json(settings);
      }
      if (req.method === 'POST') {
        const { settings } = req.body;
        if (!Array.isArray(settings)) return res.status(400).json({ message: 'Settings must be an array' });
        for (const s of settings) {
          await prisma.setting.upsert({
            where: { key: s.key },
            update: { value: String(s.value) },
            create: { key: s.key, value: String(s.value) }
          });
        }
        return res.status(200).json({ message: 'Settings updated successfully' });
      }
    }

    // -------------------------------------------------------------
    // URLS (QR Links)
    // -------------------------------------------------------------
    if (action === 'urls') {
      if (req.method === 'GET') {
        const now = new Date();
        // Tự động chuyển các link đã quá hạn hiệu lực sang ngưng kích hoạt
        await prisma.urls.updateMany({
          where: {
            is_active: true,
            expires_at: { lt: now }
          },
          data: { is_active: false }
        });

        const [urls, allUsers] = await Promise.all([
          prisma.urls.findMany({
            orderBy: { created_at: 'desc' }
          }),
          prisma.user.findMany({
            select: { id: true, name: true, email: true }
          })
        ]);
        const userMap = new Map(allUsers.map(u => [u.id, u]));
        const enriched = urls.map(u => {
          const owner = u.user_id ? userMap.get(u.user_id) : undefined;
          return {
            ...u,
            ownerName: owner?.name || null,
            ownerEmail: owner?.email || null
          };
        });
        return res.status(200).json(enriched);
      }
      if (req.method === 'DELETE') {
        const { id } = req.query;
        if (!id || typeof id !== 'string') return res.status(400).json({ message: 'Invalid ID' });
        await prisma.urls.delete({ where: { id: parseInt(id) } });
        return res.status(200).json({ message: 'URL deleted' });
      }
      if (req.method === 'PUT') {
        const { id, original_url, alias, is_active, expires_at, password } = req.body;
        if (!id) return res.status(400).json({ message: 'Invalid ID' });
        const updateData: any = {};
        if (typeof original_url === 'string') updateData.original_url = original_url;
        if (typeof alias === 'string') updateData.alias = alias;
        if (typeof is_active === 'boolean') updateData.is_active = is_active;

        if (expires_at !== undefined) {
          if (expires_at === null || expires_at === '') {
            updateData.expires_at = null;
          } else if (typeof expires_at === 'string') {
            const dateStr = expires_at.trim().length === 10 ? `${expires_at.trim()}T23:59:59+07:00` : expires_at.trim();
            const d = new Date(dateStr);
            if (!isNaN(d.getTime())) updateData.expires_at = d;
          }
        }

        if (password !== undefined) {
          updateData.password = (typeof password === 'string' && password.trim()) ? password.trim() : null;
        }

        const updated = await prisma.urls.update({
          where: { id: parseInt(id) },
          data: updateData
        });
        return res.status(200).json(updated);
      }
    }

    // -------------------------------------------------------------
    // TEST DRIVE
    // -------------------------------------------------------------
    if (action === 'test-drive') {
      if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });
      const { googleDriveFolderId, googleDriveServiceJson } = req.body;
      if (!googleDriveFolderId || !googleDriveServiceJson) return res.status(400).json({ message: 'Thiếu Folder ID hoặc Service Account JSON' });
      
      let credentials;
      try {
        credentials = JSON.parse(googleDriveServiceJson);
      } catch (err) {
        return res.status(400).json({ message: 'Định dạng JSON của Service Account không hợp lệ' });
      }
      const authClient = new google.auth.GoogleAuth({
        credentials,
        scopes: ['https://www.googleapis.com/auth/drive.file', 'https://www.googleapis.com/auth/drive'],
      });
      const drive = google.drive({ version: 'v3', auth: authClient });
      try {
        const file = await drive.files.get({ fileId: googleDriveFolderId, fields: 'id, name, mimeType', supportsAllDrives: true });
        return res.status(200).json({ message: 'Kết nối thành công!', folderName: file.data.name });
      } catch (error: any) {
        return res.status(400).json({ message: 'Không thể truy cập Folder ID. Hãy kiểm tra lại.', error: error.message });
      }
    }

    // -------------------------------------------------------------
    // TEST SMTP
    // -------------------------------------------------------------
    if (action === 'test-smtp') {
      if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });
      const { smtpHost, smtpPort, smtpUser, smtpPass } = req.body;
      if (!smtpHost || !smtpPort || !smtpUser || !smtpPass) return res.status(400).json({ message: 'Thiếu thông tin SMTP' });
      
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number(smtpPort),
        secure: Number(smtpPort) === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });
      try {
        await transporter.verify();
        await transporter.sendMail({
          from: `"RCHG Studio Admin" <${smtpUser}>`,
          to: smtpUser,
          subject: "Kiểm tra kết nối SMTP RCHG Studio",
          text: "Xin chúc mừng! Kết nối SMTP của hệ thống RCHG Studio hoạt động bình thường.",
          html: "<p>Xin chúc mừng! Kết nối <b>SMTP</b> của hệ thống hoạt động bình thường.</p>"
        });
        return res.status(200).json({ message: 'Kết nối thành công! Đã gửi một email kiểm tra.' });
      } catch (error: any) {
        return res.status(400).json({ message: 'Không thể kết nối SMTP.', error: error.message });
      }
    }

    // -------------------------------------------------------------
    // SUBSCRIPTION ORDERS (Quản lý chuyển khoản & Gia hạn)
    // -------------------------------------------------------------
    if (action === 'subscription-orders') {
      if (req.method === 'GET') {
        const orders = await prisma.subscriptionOrder.findMany({
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
                subscriptionPlan: true,
                subscriptionExpiresAt: true,
                isLifetime: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        });
        return res.status(200).json(orders);
      }

      // Xử lý duyệt hoặc từ chối đơn chuyển khoản
      if (req.method === 'PUT') {
        const { id, status, note } = req.body;
        if (!id || !status) {
          return res.status(400).json({ message: 'Thiếu id hoặc status' });
        }

        const order = await prisma.subscriptionOrder.findUnique({
          where: { id },
          include: { user: true }
        });

        if (!order) {
          return res.status(404).json({ message: 'Không tìm thấy đơn gia hạn' });
        }

        if (status === 'APPROVED') {
          // Kích hoạt gói cho user
          const currentUser = order.user;
          const isLifetime = order.planDays >= 99999 || order.planKey === 'plan_lifetime';

          let newExpiresAt: Date | null = null;
          let newPlan = order.planKey.toUpperCase();

          if (!isLifetime) {
            // Nếu user hiện tại còn hạn dùng thì cộng dồn từ ngày hết hạn cũ, ngược lại cộng từ bây giờ
            const baseDate = (currentUser.subscriptionExpiresAt && new Date(currentUser.subscriptionExpiresAt) > new Date())
              ? new Date(currentUser.subscriptionExpiresAt)
              : new Date();
            newExpiresAt = new Date(baseDate.getTime() + order.planDays * 24 * 60 * 60 * 1000);
          }

          // Cập nhật User
          await prisma.user.update({
            where: { id: order.userId },
            data: {
              role: 'USER',
              subscriptionPlan: newPlan,
              subscriptionExpiresAt: isLifetime ? null : newExpiresAt,
              isLifetime: isLifetime
            }
          });

          // Cập nhật Order
          const updatedOrder = await prisma.subscriptionOrder.update({
            where: { id },
            data: { status: 'APPROVED', note: note || order.note }
          });

          // Gửi email thông báo gia hạn thành công cho người dùng
          (async () => {
            try {
              const { sendSubscriptionSuccessEmail } = await import('../_lib/email.js');
              await sendSubscriptionSuccessEmail(currentUser, order.planTitle, newExpiresAt, isLifetime);
            } catch (err: any) {
              console.error('Lỗi khi gửi email thông báo gia hạn thành công:', err.message);
            }
          })();

          return res.status(200).json({
            message: 'Đã phê duyệt đơn và kích hoạt gia hạn thành công cho người dùng!',
            order: updatedOrder
          });
        }

        if (status === 'REJECTED') {
          const updatedOrder = await prisma.subscriptionOrder.update({
            where: { id },
            data: { status: 'REJECTED', note: note || order.note }
          });
          return res.status(200).json({
            message: 'Đã từ chối đơn gia hạn',
            order: updatedOrder
          });
        }

        return res.status(400).json({ message: 'Trạng thái không hợp lệ' });
      }

      if (req.method === 'DELETE') {
        const { id } = req.query;
        if (!id || typeof id !== 'string') return res.status(400).json({ message: 'Invalid ID' });
        await prisma.subscriptionOrder.delete({ where: { id } });
        return res.status(200).json({ message: 'Đã xóa đơn gia hạn' });
      }
    }

    // -------------------------------------------------------------
    // BACKUP & RESTORE GOOGLE DRIVE
    // -------------------------------------------------------------
    if (action === 'backup-drive') {
      const { performBackupToDrive, listDriveBackups, restoreDatabaseFromDrive } = await import('../_lib/drive-backup.js');

      if (req.method === 'GET') {
        try {
          const files = await listDriveBackups();
          const lastInfoSetting = await prisma.setting.findUnique({ where: { key: 'lastDriveBackupInfo' } });
          const scheduleSetting = await prisma.setting.findUnique({ where: { key: 'driveBackupSchedule' } });
          
          return res.status(200).json({
            files,
            lastInfo: lastInfoSetting?.value ? JSON.parse(lastInfoSetting.value) : null,
            schedule: scheduleSetting?.value || 'daily'
          });
        } catch (err: any) {
          return res.status(500).json({ message: 'Không thể tải danh sách backup: ' + err.message });
        }
      }

      if (req.method === 'POST') {
        const { includeDb = true, includeSource = true, frequencyTag = 'manual', keepCount = 10, schedule, restoreFileId } = req.body || {};
        
        // Nếu là yêu cầu khôi phục Database từ Google Drive
        if (restoreFileId) {
          try {
            const resRestore = await restoreDatabaseFromDrive(restoreFileId);
            return res.status(200).json(resRestore);
          } catch (err: any) {
            return res.status(500).json({ message: 'Lỗi khôi phục cơ sở dữ liệu: ' + err.message });
          }
        }

        // Nếu chỉ cập nhật lịch trình sao lưu
        if (schedule) {
          await prisma.setting.upsert({
            where: { key: 'driveBackupSchedule' },
            update: { value: schedule },
            create: { key: 'driveBackupSchedule', value: schedule }
          });
          return res.status(200).json({ message: 'Đã cập nhật lịch trình sao lưu thành công!' });
        }

        try {
          const result = await performBackupToDrive({
            includeDb,
            includeSource,
            frequencyTag,
            keepCount: Number(keepCount) || 10
          });

          return res.status(200).json({
            message: 'Sao lưu CSDL và mã nguồn lên Google Drive thành công!',
            result
          });
        } catch (err: any) {
          return res.status(500).json({ message: 'Lỗi sao lưu lên Google Drive: ' + err.message });
        }
      }
    }

    // -------------------------------------------------------------
    // OVERVIEW STATS
    // -------------------------------------------------------------
    if (action === 'overview') {
      if (req.method !== 'GET') return res.status(405).json({ message: 'Method not allowed' });
      const [
        usersCount,
        ordersPendingCount,
        framesCount,
        urlsCount,
        quizzesCount,
        quizSubmissionsCount,
        syllabusesCount,
        attendanceCount,
        attendanceRecordsCount,
        leaderboardsCount,
        studentsCount,
        battlesCount,
        pdfChatsCount,
        qaRoomsCount,
        practicesCount,
        practiceSubmissionsCount
      ] = await Promise.all([
        prisma.user.count(),
        prisma.subscriptionOrder.count({ where: { status: 'PENDING' } }),
        prisma.frame.count(),
        prisma.urls.count(),
        prisma.quizPackage.count(),
        prisma.quizSubmission.count(),
        prisma.syllabusSubject.count(),
        prisma.attendanceSession.count(),
        prisma.attendanceRecord.count(),
        prisma.leaderboardGroup.count(),
        prisma.studentScore.count(),
        prisma.liveBattleRoom.count(),
        prisma.pdfChatSession.count(),
        prisma.qaRoom.count(),
        prisma.practiceAssignment.count(),
        prisma.practiceSubmission.count()
      ]);

      return res.status(200).json({
        usersCount,
        ordersPendingCount,
        framesCount,
        urlsCount,
        quizzesCount,
        quizSubmissionsCount,
        syllabusesCount,
        attendanceCount,
        attendanceRecordsCount,
        leaderboardsCount,
        studentsCount,
        battlesCount,
        pdfChatsCount,
        qaRoomsCount,
        practicesCount,
        practiceSubmissionsCount
      });
    }

    // -------------------------------------------------------------
    // USER APPS DATA MANAGEMENT (Quản lý dữ liệu ứng dụng theo người dùng)
    // -------------------------------------------------------------
    if (action === 'user-apps') {
      const app = (req.query?.app as string) || (req.body?.app as string);
      const filterUserId = req.query?.userId as string | undefined;

      // Helper map userId -> { name, email }
      const loadUsersMap = async () => {
        const allUsers = await prisma.user.findMany({
          select: { id: true, name: true, email: true }
        });
        const map = new Map<string, { name: string | null; email: string }>();
        for (const u of allUsers) map.set(u.id, { name: u.name, email: u.email });
        return map;
      };

      if (req.method === 'GET') {
        const usersMap = await loadUsersMap();
        const attachOwner = (items: any[], uidField = 'userId') =>
          items.map(item => {
            const owner = item[uidField] ? usersMap.get(item[uidField]) : undefined;
            return {
              ...item,
              ownerName: owner?.name || null,
              ownerEmail: owner?.email || null
            };
          });

        if (app === 'quizzes') {
          const [rows, subCounts] = await Promise.all([
            filterUserId
              ? prisma.$queryRaw<any[]>`
                  SELECT id, "userId", title, subject, code, "isOpen", "createdAt",
                         COALESCE(jsonb_array_length(questions::jsonb), 0)::int AS "questionCount"
                  FROM "QuizPackage"
                  WHERE "userId" = ${filterUserId}
                  ORDER BY "createdAt" DESC
                `
              : prisma.$queryRaw<any[]>`
                  SELECT id, "userId", title, subject, code, "isOpen", "createdAt",
                         COALESCE(jsonb_array_length(questions::jsonb), 0)::int AS "questionCount"
                  FROM "QuizPackage"
                  ORDER BY "createdAt" DESC
                `,
            prisma.quizSubmission.groupBy({ by: ['quizId'], _count: { id: true } })
          ]);
          const countMap = new Map(subCounts.map(s => [s.quizId, s._count.id]));
          const mapped = rows.map(r => ({
            ...r,
            submissionCount: countMap.get(r.id) || 0
          }));
          return res.status(200).json(attachOwner(mapped));
        }

        if (app === 'syllabuses') {
          const rows = filterUserId
            ? await prisma.$queryRaw<any[]>`
                SELECT id, "userId", name, "schoolName", "departmentName", "sourceType", "createdAt",
                       COALESCE(jsonb_array_length(tree::jsonb), 0)::int AS "chapterCount"
                FROM "SyllabusSubject"
                WHERE "userId" = ${filterUserId}
                ORDER BY "createdAt" DESC
              `
            : await prisma.$queryRaw<any[]>`
                SELECT id, "userId", name, "schoolName", "departmentName", "sourceType", "createdAt",
                       COALESCE(jsonb_array_length(tree::jsonb), 0)::int AS "chapterCount"
                FROM "SyllabusSubject"
                ORDER BY "createdAt" DESC
              `;
          return res.status(200).json(attachOwner(rows));
        }

        if (app === 'attendance') {
          const where = filterUserId ? { userId: filterUserId } : undefined;
          const rows = await prisma.attendanceSession.findMany({
            where,
            include: { _count: { select: { records: true } } },
            orderBy: { createdAt: 'desc' }
          });
          const mapped = rows.map(r => ({
            id: r.id,
            userId: r.userId,
            title: r.title,
            className: r.className,
            code: r.code,
            isOpen: r.isOpen,
            requireGps: r.requireGps,
            recordCount: r._count.records,
            createdAt: r.createdAt
          }));
          return res.status(200).json(attachOwner(mapped));
        }

        if (app === 'leaderboards') {
          const where = filterUserId ? { userId: filterUserId } : undefined;
          const rows = await prisma.leaderboardGroup.findMany({
            where,
            include: { _count: { select: { students: true } } },
            orderBy: { createdAt: 'desc' }
          });
          const mapped = rows.map(r => ({
            id: r.id,
            userId: r.userId,
            name: r.name,
            className: r.className,
            description: r.description,
            studentCount: r._count.students,
            createdAt: r.createdAt
          }));
          return res.status(200).json(attachOwner(mapped));
        }

        if (app === 'battles') {
          const rows = filterUserId
            ? await prisma.$queryRaw<any[]>`
                SELECT r.id, r."userId", r.title, r."pinCode", r.status, r."createdAt",
                       COALESCE(jsonb_array_length(r.questions::jsonb), 0)::int AS "questionCount",
                       (SELECT COUNT(*)::int FROM "LiveBattlePlayer" p WHERE p."roomId" = r.id) AS "playerCount"
                FROM "LiveBattleRoom" r
                WHERE r."userId" = ${filterUserId}
                ORDER BY r."createdAt" DESC
              `
            : await prisma.$queryRaw<any[]>`
                SELECT r.id, r."userId", r.title, r."pinCode", r.status, r."createdAt",
                       COALESCE(jsonb_array_length(r.questions::jsonb), 0)::int AS "questionCount",
                       (SELECT COUNT(*)::int FROM "LiveBattlePlayer" p WHERE p."roomId" = r.id) AS "playerCount"
                FROM "LiveBattleRoom" r
                ORDER BY r."createdAt" DESC
              `;
          return res.status(200).json(attachOwner(rows));
        }

        if (app === 'pdfchats') {
          const rows = filterUserId
            ? await prisma.$queryRaw<any[]>`
                SELECT id, "userId", "fileName", "fileSize", "pageCount", "createdAt",
                       COALESCE(jsonb_array_length(messages::jsonb), 0)::int AS "messageCount"
                FROM "PdfChatSession"
                WHERE "userId" = ${filterUserId}
                ORDER BY "createdAt" DESC
              `
            : await prisma.$queryRaw<any[]>`
                SELECT id, "userId", "fileName", "fileSize", "pageCount", "createdAt",
                       COALESCE(jsonb_array_length(messages::jsonb), 0)::int AS "messageCount"
                FROM "PdfChatSession"
                ORDER BY "createdAt" DESC
              `;
          return res.status(200).json(attachOwner(rows));
        }

        if (app === 'qarooms') {
          const rows = await prisma.qaRoom.findMany({
            include: { _count: { select: { questions: true } } },
            orderBy: { createdAt: 'desc' }
          });
          const mapped = rows.map(r => ({
            id: r.id,
            code: r.code,
            title: r.title,
            subject: r.subject,
            teacherName: r.teacherName,
            isOpen: r.isOpen,
            questionCount: r._count.questions,
            createdAt: r.createdAt
          }));
          return res.status(200).json(mapped);
        }

        if (app === 'practices') {
          const rows = await prisma.practiceAssignment.findMany({
            where: filterUserId ? { userId: filterUserId } : {},
            include: { _count: { select: { submissions: true } } },
            orderBy: { createdAt: 'desc' }
          });
          const mapped = rows.map(r => ({
            id: r.id,
            userId: r.userId,
            title: r.title,
            code: r.shareCode,
            className: r.className,
            isOpen: r.isOpen,
            submissionCount: r._count.submissions,
            createdAt: r.createdAt
          }));
          return res.status(200).json(attachOwner(mapped));
        }

        return res.status(400).json({ message: 'Ứng dụng không hợp lệ' });
      }

      if (req.method === 'PATCH') {
        const { id, isOpen } = req.body || {};
        if (!id || typeof isOpen !== 'boolean') {
          return res.status(400).json({ message: 'Thiếu ID hoặc trạng thái' });
        }
        if (app === 'quizzes') {
          const updated = await prisma.quizPackage.update({ where: { id }, data: { isOpen } });
          return res.status(200).json(updated);
        }
        if (app === 'attendance') {
          const updated = await prisma.attendanceSession.update({ where: { id }, data: { isOpen } });
          return res.status(200).json(updated);
        }
        if (app === 'qarooms') {
          const updated = await prisma.qaRoom.update({ where: { id }, data: { isOpen } });
          return res.status(200).json(updated);
        }
        if (app === 'practices') {
          const updated = await prisma.practiceAssignment.update({ where: { id }, data: { isOpen } });
          return res.status(200).json(updated);
        }
        return res.status(400).json({ message: 'Ứng dụng không hỗ trợ cập nhật trạng thái' });
      }

      if (req.method === 'DELETE') {
        const id = (req.query?.id as string) || (req.body?.id as string);
        if (!id) return res.status(400).json({ message: 'Thiếu ID cần xóa' });

        if (app === 'quizzes') {
          await prisma.quizSubmission.deleteMany({ where: { quizId: id } });
          await prisma.quizPackage.delete({ where: { id } });
          return res.status(200).json({ message: 'Đã xóa bộ đề thi và bài nộp liên quan' });
        }
        if (app === 'syllabuses') {
          await prisma.syllabusSubject.delete({ where: { id } });
          return res.status(200).json({ message: 'Đã xóa đề cương học phần' });
        }
        if (app === 'attendance') {
          await prisma.attendanceSession.delete({ where: { id } });
          return res.status(200).json({ message: 'Đã xóa phiên điểm danh' });
        }
        if (app === 'leaderboards') {
          await prisma.leaderboardGroup.delete({ where: { id } });
          return res.status(200).json({ message: 'Đã xóa bảng vinh danh' });
        }
        if (app === 'battles') {
          await prisma.liveBattleRoom.delete({ where: { id } });
          return res.status(200).json({ message: 'Đã xóa phòng đấu trường' });
        }
        if (app === 'pdfchats') {
          await prisma.pdfChatSession.delete({ where: { id } });
          return res.status(200).json({ message: 'Đã xóa phiên hỏi đáp PDF' });
        }
        if (app === 'qarooms') {
          await prisma.qaRoom.delete({ where: { id } });
          return res.status(200).json({ message: 'Đã xóa phòng hỏi đáp Q&A' });
        }
        if (app === 'practices') {
          await prisma.practiceAssignment.delete({ where: { id } });
          return res.status(200).json({ message: 'Đã xóa đợt nộp bài thực hành' });
        }

        return res.status(400).json({ message: 'Ứng dụng không hợp lệ' });
      }
    }

    return res.status(405).json({ message: 'Method not allowed' });
  } catch (error: any) {
    if (error.message === 'Unauthorized' || error.message === 'Forbidden') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    console.error('Admin API Error:', error);
    return res.status(500).json({ message: 'Internal server error: ' + error.message });
  }
}
