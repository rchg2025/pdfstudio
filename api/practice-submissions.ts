import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createHash, randomBytes } from 'crypto';
import { Readable } from 'stream';
import jwt from 'jsonwebtoken';
import JSZip from 'jszip';
import { prisma } from './_lib/prisma.js';
import { requireAuth, type JwtPayload } from './_lib/auth.js';
import { getGoogleDriveClient } from './_lib/drive-backup.js';

function sanitizeDriveName(input: string, fallback = 'Folder'): string {
  const cleaned = (input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9_\-.\s]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
  return cleaned || fallback;
}

function generateShareCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'NB';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

function hashEditToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function isWithinSubmissionWindow(
  assignment: { isOpen: boolean; startsAt: Date | null; endsAt: Date | null },
  now = new Date()
): boolean {
  return assignment.isOpen &&
    (!assignment.startsAt || assignment.startsAt <= now) &&
    (!assignment.endsAt || assignment.endsAt >= now);
}

function parseOptionalDate(value: unknown): Date | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function isOptionalDateInputValid(value: unknown): boolean {
  return value == null || value === '' ||
    (typeof value === 'string' && !value.trim()) ||
    parseOptionalDate(value) !== null;
}

let practiceSubmissionSchemaReady: Promise<void> | null = null;

async function ensurePracticeSubmissionSchema(): Promise<void> {
  practiceSubmissionSchemaReady ??= (async () => {
    await prisma.$executeRawUnsafe(
      'ALTER TABLE "PracticeAssignment" ADD COLUMN IF NOT EXISTS "startsAt" TIMESTAMP(3)'
    );
    await prisma.$executeRawUnsafe(
      'ALTER TABLE "PracticeAssignment" ADD COLUMN IF NOT EXISTS "endsAt" TIMESTAMP(3)'
    );
    await prisma.$executeRawUnsafe(
      'ALTER TABLE "PracticeSubmission" ADD COLUMN IF NOT EXISTS "editTokenHash" TEXT'
    );
    await prisma.$executeRawUnsafe(
      'CREATE UNIQUE INDEX IF NOT EXISTS "PracticeSubmission_editTokenHash_key" ON "PracticeSubmission"("editTokenHash")'
    );
  })();
  await practiceSubmissionSchemaReady;
}

function authenticateRequest(req: VercelRequest): JwtPayload {
  if (req.headers.authorization?.startsWith('Bearer ')) {
    return requireAuth(req);
  }
  const tokenParam = typeof req.query.token === 'string' ? req.query.token : '';
  if (!tokenParam) {
    throw new Error('Unauthorized');
  }
  const secret = process.env.JWT_SECRET || 'fallback-dev-secret';
  return jwt.verify(tokenParam, secret) as JwtPayload;
}

async function getOrCreateDriveFolder(drive: any, name: string, parentId: string): Promise<string> {
  const escaped = name.replace(/'/g, "\\'");
  const query = `name='${escaped}' and '${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const search = await drive.files.list({
    q: query,
    spaces: 'drive',
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
    corpora: 'allDrives',
    fields: 'files(id, name)',
  });

  if (search.data.files && search.data.files.length > 0) {
    return search.data.files[0].id!;
  }

  const created = await drive.files.create({
    requestBody: {
      name,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId],
    },
    fields: 'id',
    supportsAllDrives: true,
  });

  return created.data.id!;
}

async function ensureAssignmentDriveFolder(
  drive: any,
  systemRootFolderId: string,
  assignment: { id: string; userId: string; title: string; shareCode: string; driveFolderId: string | null }
): Promise<string> {
  if (assignment.driveFolderId) {
    return assignment.driveFolderId;
  }

  const owner = await prisma.user.findUnique({
    where: { id: assignment.userId },
    select: { id: true, name: true, email: true },
  });

  const appRootId = await getOrCreateDriveFolder(drive, 'NopBaiThucHanh', systemRootFolderId);
  const ownerLabel = sanitizeDriveName(owner?.name || owner?.email?.split('@')[0] || 'User', 'User');
  const userFolderName = `${ownerLabel}_${assignment.userId.slice(-6)}`;
  const userFolderId = await getOrCreateDriveFolder(drive, userFolderName, appRootId);

  const assignLabel = sanitizeDriveName(assignment.title, 'BaiTap');
  const assignFolderName = `${assignLabel}_${assignment.shareCode}`;
  const assignFolderId = await getOrCreateDriveFolder(drive, assignFolderName, userFolderId);

  await prisma.practiceAssignment.update({
    where: { id: assignment.id },
    data: { driveFolderId: assignFolderId },
  });

  return assignFolderId;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const action = String(req.query.action || '');

  try {
    await ensurePracticeSubmissionSchema();

    // =========================================================================
    // 1. PUBLIC ENDPOINTS (SINH VIÊN XEM THÔNG TIN & NỘP BÀI)
    // =========================================================================
    if (req.method === 'GET' && action === 'public-info') {
      const code = String(req.query.code || '').trim().toUpperCase();
      if (!code) {
        return res.status(400).json({ message: 'Vui lòng cung cấp mã nộp.' });
      }

      const assignment = await prisma.practiceAssignment.findUnique({
        where: { shareCode: code },
      });

      if (!assignment) {
        return res.status(404).json({ message: 'Không tìm thấy mã nộp này.' });
      }

      const owner = await prisma.user.findUnique({
        where: { id: assignment.userId },
        select: { name: true, email: true },
      });

      return res.status(200).json({
        assignment: {
          id: assignment.id,
          shareCode: assignment.shareCode,
          title: assignment.title,
          className: assignment.className,
          description: assignment.description,
          isOpen: isWithinSubmissionWindow(assignment),
          isManuallyOpen: assignment.isOpen,
          startsAt: assignment.startsAt,
          endsAt: assignment.endsAt,
          allowMultipleFiles: assignment.allowMultipleFiles,
          maxFileSizeMb: assignment.maxFileSizeMb,
          ownerName: owner?.name || owner?.email || 'Người quản lý',
        },
      });
    }

    if (req.method === 'GET' && action === 'edit-info') {
      const code = String(req.query.code || '').trim().toUpperCase();
      const token = String(req.headers['x-edit-token'] || '');
      if (!code || !token) {
        return res.status(400).json({ message: 'Liên kết sửa không hợp lệ hoặc đã hết hạn.' });
      }

      const assignment = await prisma.practiceAssignment.findUnique({ where: { shareCode: code } });
      if (!assignment) {
        return res.status(404).json({ message: 'Không tìm thấy đợt nộp.' });
      }

      const submission = await prisma.practiceSubmission.findUnique({
        where: { editTokenHash: hashEditToken(token) },
        include: { files: { orderBy: { createdAt: 'asc' } } },
      });
      if (!submission || submission.assignmentId !== assignment.id) {
        return res.status(404).json({ message: 'Liên kết sửa không hợp lệ hoặc đã hết hạn.' });
      }
      if (!isWithinSubmissionWindow(assignment)) {
        return res.status(403).json({ message: 'Đã hết thời gian cho phép sửa nội dung.' });
      }

      const owner = await prisma.user.findUnique({
        where: { id: assignment.userId },
        select: { name: true, email: true },
      });
      return res.status(200).json({
        assignment: {
          id: assignment.id,
          shareCode: assignment.shareCode,
          title: assignment.title,
          className: assignment.className,
          description: assignment.description,
          isOpen: true,
          isManuallyOpen: assignment.isOpen,
          startsAt: assignment.startsAt,
          endsAt: assignment.endsAt,
          allowMultipleFiles: assignment.allowMultipleFiles,
          maxFileSizeMb: assignment.maxFileSizeMb,
          ownerName: owner?.name || owner?.email || 'Người quản lý',
        },
        submission,
      });
    }

    if (req.method === 'POST' && action === 'submit') {
      const { code, studentName, className, submitType, groupMembers, description, files } = req.body || {};
      const cleanCode = String(code || '').trim().toUpperCase();
      const cleanStudent = String(studentName || '').trim();
      const cleanClass = String(className || '').trim();
      const cleanType = submitType === 'GROUP' ? 'GROUP' : 'INDIVIDUAL';
      const cleanDesc = String(description || '').trim();

      if (!cleanCode || !cleanStudent || !cleanClass) {
        return res.status(400).json({ message: 'Vui lòng điền đầy đủ Mã nộp, Họ và tên và Đơn vị / Nhóm.' });
      }

      const assignment = await prisma.practiceAssignment.findUnique({
        where: { shareCode: cleanCode },
      });

      if (!assignment) {
        return res.status(404).json({ message: 'Không tìm thấy mã nộp.' });
      }
      if (!isWithinSubmissionWindow(assignment)) {
        return res.status(403).json({ message: 'Hiện không trong thời gian cho phép nộp.' });
      }

      const parsedMembers: string[] = Array.isArray(groupMembers)
        ? groupMembers.map((m: any) => String(m || '').trim()).filter(Boolean)
        : [];

      if (cleanType === 'GROUP' && parsedMembers.length === 0) {
        return res.status(400).json({ message: 'Vui lòng nhập ít nhất 1 thành viên khi nộp theo hình thức Nhóm.' });
      }

      const uploadFiles = Array.isArray(files) ? files : [];
      if (uploadFiles.length === 0) {
        return res.status(400).json({ message: 'Vui lòng chọn ít nhất 1 tệp bài làm để tải lên.' });
      }

      const { drive, folderId: systemRootFolderId } = await getGoogleDriveClient();
      const targetFolderId = await ensureAssignmentDriveFolder(drive, systemRootFolderId, assignment);

      const uploadedRecords: Array<{
        fileName: string;
        mimeType: string;
        fileSize: number;
        driveFileId: string;
        driveViewUrl: string;
      }> = [];

      for (const f of uploadFiles) {
        const rawBase64 = String(f?.fileBase64 || '');
        const fileName = String(f?.fileName || `bai-nop-${Date.now()}`).trim();
        const mimeType = String(f?.mimeType || 'application/octet-stream');
        const base64Data = rawBase64.replace(/^data:[^;]+;base64,/, '');
        const buffer = Buffer.from(base64Data, 'base64');

        if (!buffer.length) continue;

        const maxBytes = (assignment.maxFileSizeMb || 100) * 1024 * 1024;
        if (buffer.length > maxBytes) {
          return res.status(400).json({
            message: `Tệp "${fileName}" vượt quá dung lượng tối đa ${assignment.maxFileSizeMb}MB.`,
          });
        }

        const driveFileName = `[${sanitizeDriveName(cleanClass, 'DonVi')}] ${sanitizeDriveName(cleanStudent, 'NguoiNop')} - ${fileName}`;
        const stream = Readable.from(buffer);

        const uploaded = await drive.files.create({
          requestBody: {
            name: driveFileName,
            parents: [targetFolderId],
            description: `Người nộp: ${cleanStudent} | Đơn vị / Nhóm: ${cleanClass} | Đợt: ${assignment.title}`,
          },
          media: {
            mimeType,
            body: stream,
          },
          fields: 'id, webViewLink',
          supportsAllDrives: true,
        });

        const driveFileId = uploaded.data.id!;
        await drive.permissions
          .create({
            fileId: driveFileId,
            requestBody: { role: 'reader', type: 'anyone' },
            supportsAllDrives: true,
          })
          .catch(() => {});

        uploadedRecords.push({
          fileName,
          mimeType,
          fileSize: Number(f?.fileSize || buffer.length),
          driveFileId,
          driveViewUrl: uploaded.data.webViewLink || `https://drive.google.com/file/d/${driveFileId}/view`,
        });
      }

      if (uploadedRecords.length === 0) {
        return res.status(400).json({ message: 'Không có tệp hợp lệ nào được tải lên.' });
      }

      const editToken = randomBytes(32).toString('base64url');
      const submission = await prisma.practiceSubmission.create({
        data: {
          assignmentId: assignment.id,
          userId: assignment.userId,
          studentName: cleanStudent,
          className: cleanClass,
          submitType: cleanType,
          groupMembers: cleanType === 'GROUP' ? JSON.stringify(parsedMembers) : null,
          description: cleanDesc || null,
          editTokenHash: hashEditToken(editToken),
          files: {
            create: uploadedRecords,
          },
        },
        include: {
          files: true,
        },
      });

      return res.status(201).json({
        success: true,
        message: 'Nộp thành công!',
        submission,
        editToken,
      });
    }

    if (req.method === 'PATCH' && action === 'edit-submission') {
      const { token, studentName, className, submitType, groupMembers, description, files, removeFileIds } = req.body || {};
      const cleanToken = String(token || '');
      const cleanStudent = String(studentName || '').trim();
      const cleanClass = String(className || '').trim();
      const cleanType = submitType === 'GROUP' ? 'GROUP' : 'INDIVIDUAL';
      const cleanDesc = String(description || '').trim();

      if (!cleanToken || !cleanStudent || !cleanClass) {
        return res.status(400).json({ message: 'Vui lòng nhập đầy đủ Họ và tên và Đơn vị / Nhóm.' });
      }

      const existing = await prisma.practiceSubmission.findUnique({
        where: { editTokenHash: hashEditToken(cleanToken) },
        include: { assignment: true, files: true },
      });
      if (!existing) {
        return res.status(404).json({ message: 'Liên kết sửa không hợp lệ hoặc đã hết hạn.' });
      }
      if (!isWithinSubmissionWindow(existing.assignment)) {
        return res.status(403).json({ message: 'Đã hết thời gian cho phép sửa nội dung.' });
      }

      const parsedMembers: string[] = Array.isArray(groupMembers)
        ? groupMembers.map((member: unknown) => String(member || '').trim()).filter(Boolean)
        : [];
      if (cleanType === 'GROUP' && parsedMembers.length === 0) {
        return res.status(400).json({ message: 'Vui lòng nhập ít nhất 1 thành viên khi chọn hình thức Nhóm.' });
      }

      const uploadFiles = Array.isArray(files) ? files : [];
      const requestedRemoveIds = Array.isArray(removeFileIds)
        ? [...new Set(removeFileIds.map(String))]
        : [];
      const existingFileIds = new Set(existing.files.map((file) => file.id));
      if (requestedRemoveIds.some((id) => !existingFileIds.has(id))) {
        return res.status(400).json({ message: 'Danh sách tệp cần gỡ không hợp lệ.' });
      }
      const remainingFileCount = existing.files.length - requestedRemoveIds.length;
      if (remainingFileCount + uploadFiles.length === 0) {
        return res.status(400).json({ message: 'Cần giữ lại hoặc tải lên ít nhất 1 tệp.' });
      }
      if (!existing.assignment.allowMultipleFiles && remainingFileCount + uploadFiles.length > 1) {
        return res.status(400).json({ message: 'Đợt này chỉ cho phép 1 tệp.' });
      }

      const addedFiles: Array<{
        fileName: string;
        mimeType: string;
        fileSize: number;
        driveFileId: string;
        driveViewUrl: string;
      }> = [];
      if (uploadFiles.length > 0) {
        const { drive, folderId: systemRootFolderId } = await getGoogleDriveClient();
        const targetFolderId = await ensureAssignmentDriveFolder(
          drive,
          systemRootFolderId,
          existing.assignment
        );

        for (const file of uploadFiles) {
          const rawBase64 = String(file?.fileBase64 || '');
          const fileName = String(file?.fileName || `tep-${Date.now()}`).trim();
          const mimeType = String(file?.mimeType || 'application/octet-stream');
          const buffer = Buffer.from(rawBase64.replace(/^data:[^;]+;base64,/, ''), 'base64');
          if (!buffer.length) continue;

          const maxBytes = (existing.assignment.maxFileSizeMb || 100) * 1024 * 1024;
          if (buffer.length > maxBytes) {
            return res.status(400).json({
              message: `Tệp "${fileName}" vượt quá dung lượng tối đa ${existing.assignment.maxFileSizeMb}MB.`,
            });
          }

          const driveFileName = `[${sanitizeDriveName(cleanClass, 'DonVi')}] ${sanitizeDriveName(cleanStudent, 'NguoiNop')} - ${fileName}`;
          const uploaded = await drive.files.create({
            requestBody: {
              name: driveFileName,
              parents: [targetFolderId],
              description: `Người nộp: ${cleanStudent} | Đơn vị / Nhóm: ${cleanClass} | Đợt: ${existing.assignment.title}`,
            },
            media: { mimeType, body: Readable.from(buffer) },
            fields: 'id, webViewLink',
            supportsAllDrives: true,
          });
          const driveFileId = uploaded.data.id!;
          await drive.permissions.create({
            fileId: driveFileId,
            requestBody: { role: 'reader', type: 'anyone' },
            supportsAllDrives: true,
          }).catch(() => {});
          addedFiles.push({
            fileName,
            mimeType,
            fileSize: Number(file?.fileSize || buffer.length),
            driveFileId,
            driveViewUrl: uploaded.data.webViewLink || `https://drive.google.com/file/d/${driveFileId}/view`,
          });
        }
      }

      const finalFileCount = remainingFileCount + addedFiles.length;
      if (finalFileCount === 0) {
        return res.status(400).json({ message: 'Cần giữ lại hoặc tải lên ít nhất 1 tệp.' });
      }

      const submission = await prisma.practiceSubmission.update({
        where: { id: existing.id },
        data: {
          studentName: cleanStudent,
          className: cleanClass,
          submitType: cleanType,
          groupMembers: cleanType === 'GROUP' ? JSON.stringify(parsedMembers) : null,
          description: cleanDesc || null,
          ...((requestedRemoveIds.length > 0 || addedFiles.length > 0)
            ? {
                files: {
                  ...(requestedRemoveIds.length > 0
                    ? { deleteMany: { id: { in: requestedRemoveIds } } }
                    : {}),
                  ...(addedFiles.length > 0 ? { create: addedFiles } : {}),
                },
              }
            : {}),
        },
        include: { files: { orderBy: { createdAt: 'asc' } } },
      });

      if (requestedRemoveIds.length > 0) {
        const filesToDelete = existing.files.filter((file) => requestedRemoveIds.includes(file.id));
        try {
          const { drive } = await getGoogleDriveClient();
          for (const file of filesToDelete) {
            await drive.files.delete({ fileId: file.driveFileId, supportsAllDrives: true }).catch((error: unknown) => {
              console.warn('[PracticeSubmissions] Không thể xóa tệp Drive đã thay thế:', error);
            });
          }
        } catch (error) {
          console.warn('[PracticeSubmissions] Không thể kết nối Drive để xóa tệp đã thay thế:', error);
        }
      }

      return res.status(200).json({ success: true, message: 'Đã cập nhật nội dung.', submission });
    }

    // =========================================================================
    // 2. AUTHENTICATED ENDPOINTS (THÀNH VIÊN / GIẢNG VIÊN / ADMIN)
    // =========================================================================
    const user = authenticateRequest(req);
    const isAdmin = user.role === 'ADMIN';
    const scopeAll = isAdmin && req.query.scope === 'all';

    if (req.method === 'GET' && action === 'list-assignments') {
      const where = scopeAll ? {} : { userId: user.userId };
      const assignments = await prisma.practiceAssignment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { submissions: true } },
        },
      });
      return res.status(200).json({ assignments });
    }

    if (req.method === 'POST' && action === 'create-assignment') {
      const { title, className, description, allowMultipleFiles, maxFileSizeMb, startsAt, endsAt } = req.body || {};
      const cleanTitle = String(title || '').trim();
      if (!cleanTitle) {
        return res.status(400).json({ message: 'Vui lòng nhập tên đợt.' });
      }

      const parsedStartsAt = parseOptionalDate(startsAt);
      const parsedEndsAt = parseOptionalDate(endsAt);
      if (!isOptionalDateInputValid(startsAt) || !isOptionalDateInputValid(endsAt)) {
        return res.status(400).json({ message: 'Thời gian bắt đầu hoặc kết thúc không hợp lệ.' });
      }
      if (parsedStartsAt && parsedEndsAt && parsedEndsAt <= parsedStartsAt) {
        return res.status(400).json({ message: 'Thời gian kết thúc phải sau thời gian bắt đầu.' });
      }

      let shareCode = generateShareCode();
      for (let i = 0; i < 5; i++) {
        const exists = await prisma.practiceAssignment.findUnique({ where: { shareCode } });
        if (!exists) break;
        shareCode = generateShareCode();
      }

      let created = await prisma.practiceAssignment.create({
        data: {
          userId: user.userId,
          shareCode,
          title: cleanTitle,
          className: className ? String(className).trim() : null,
          description: description ? String(description).trim() : null,
          startsAt: parsedStartsAt,
          endsAt: parsedEndsAt,
          allowMultipleFiles: allowMultipleFiles !== false,
          maxFileSizeMb: Number(maxFileSizeMb) > 0 ? Number(maxFileSizeMb) : 100,
        },
        include: { _count: { select: { submissions: true } } },
      });

      // Tự động khởi tạo sẵn thư mục trên Google Drive cho tài khoản & đợt nộp bài
      try {
        const { drive, folderId: systemRootFolderId } = await getGoogleDriveClient();
        const driveFolderId = await ensureAssignmentDriveFolder(drive, systemRootFolderId, created);
        created = { ...created, driveFolderId };
      } catch (driveErr: any) {
        console.warn('[PracticeSubmissions] Chưa tạo sẵn thư mục Drive:', driveErr.message);
      }

      return res.status(201).json({ assignment: created });
    }

    if (req.method === 'PATCH' && action === 'update-assignment') {
      const { id, title, className, description, isOpen, startsAt, endsAt } = req.body || {};
      if (!id) return res.status(400).json({ message: 'Thiếu ID đợt nộp bài.' });

      const existing = await prisma.practiceAssignment.findUnique({ where: { id: String(id) } });
      if (!existing) return res.status(404).json({ message: 'Không tìm thấy đợt nộp bài.' });
      if (!isAdmin && existing.userId !== user.userId) {
        return res.status(403).json({ message: 'Không có quyền chỉnh sửa đợt nộp bài này.' });
      }

      const parsedStartsAt = startsAt === undefined ? existing.startsAt : parseOptionalDate(startsAt);
      const parsedEndsAt = endsAt === undefined ? existing.endsAt : parseOptionalDate(endsAt);
      if ((startsAt !== undefined && !isOptionalDateInputValid(startsAt)) ||
          (endsAt !== undefined && !isOptionalDateInputValid(endsAt))) {
        return res.status(400).json({ message: 'Thời gian bắt đầu hoặc kết thúc không hợp lệ.' });
      }
      if (parsedStartsAt && parsedEndsAt && parsedEndsAt <= parsedStartsAt) {
        return res.status(400).json({ message: 'Thời gian kết thúc phải sau thời gian bắt đầu.' });
      }

      const updated = await prisma.practiceAssignment.update({
        where: { id: existing.id },
        data: {
          ...(typeof title === 'string' && title.trim() ? { title: title.trim() } : {}),
          ...(typeof className === 'string' ? { className: className.trim() || null } : {}),
          ...(typeof description === 'string' ? { description: description.trim() || null } : {}),
          ...(typeof isOpen === 'boolean' ? { isOpen } : {}),
          ...(startsAt !== undefined ? { startsAt: parsedStartsAt } : {}),
          ...(endsAt !== undefined ? { endsAt: parsedEndsAt } : {}),
        },
        include: { _count: { select: { submissions: true } } },
      });

      return res.status(200).json({ assignment: updated });
    }

    if (req.method === 'DELETE' && action === 'delete-assignment') {
      const id = String(req.query.id || '');
      if (!id) return res.status(400).json({ message: 'Thiếu ID đợt nộp bài.' });

      const existing = await prisma.practiceAssignment.findUnique({
        where: { id },
        include: { submissions: { include: { files: true } } },
      });
      if (!existing) return res.status(404).json({ message: 'Không tìm thấy đợt nộp bài.' });
      if (!isAdmin && existing.userId !== user.userId) {
        return res.status(403).json({ message: 'Không có quyền xóa đợt nộp bài này.' });
      }

      try {
        const { drive } = await getGoogleDriveClient();
        for (const sub of existing.submissions) {
          for (const f of sub.files) {
            await drive.files.delete({ fileId: f.driveFileId, supportsAllDrives: true }).catch(() => {});
          }
        }
      } catch {}

      await prisma.practiceAssignment.delete({ where: { id } });
      return res.status(200).json({ success: true });
    }

    if (req.method === 'GET' && action === 'list-submissions') {
      const assignmentId = req.query.assignmentId ? String(req.query.assignmentId) : undefined;
      const where: any = scopeAll ? {} : { userId: user.userId };
      if (assignmentId) {
        where.assignmentId = assignmentId;
      }

      const submissions = await prisma.practiceSubmission.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          files: { orderBy: { createdAt: 'asc' } },
          assignment: {
            select: { id: true, title: true, shareCode: true },
          },
        },
      });

      return res.status(200).json({ submissions });
    }

    if (req.method === 'DELETE' && action === 'delete-submission') {
      const id = String(req.query.id || '');
      if (!id) return res.status(400).json({ message: 'Thiếu ID bài nộp.' });

      const existing = await prisma.practiceSubmission.findUnique({
        where: { id },
        include: { files: true },
      });
      if (!existing) return res.status(404).json({ message: 'Không tìm thấy bài nộp.' });
      if (!isAdmin && existing.userId !== user.userId) {
        return res.status(403).json({ message: 'Không có quyền xóa bài nộp này.' });
      }

      try {
        const { drive } = await getGoogleDriveClient();
        for (const f of existing.files) {
          await drive.files.delete({ fileId: f.driveFileId, supportsAllDrives: true }).catch(() => {});
        }
      } catch {}

      await prisma.practiceSubmission.delete({ where: { id } });
      return res.status(200).json({ success: true });
    }

    if (req.method === 'GET' && (action === 'download-file' || action === 'preview-file')) {
      const fileRecordId = String(req.query.fileId || '');
      if (!fileRecordId) return res.status(400).json({ message: 'Thiếu fileId.' });

      const fileRecord = await prisma.practiceSubmissionFile.findUnique({
        where: { id: fileRecordId },
        include: { submission: true },
      });

      if (!fileRecord) return res.status(404).json({ message: 'Không tìm thấy tệp.' });
      if (!isAdmin && fileRecord.submission.userId !== user.userId) {
        return res.status(403).json({ message: 'Không có quyền truy cập tệp này.' });
      }

      const { drive } = await getGoogleDriveClient();
      const driveRes = await drive.files.get(
        { fileId: fileRecord.driveFileId, alt: 'media', supportsAllDrives: true },
        { responseType: 'arraybuffer' }
      );

      const buffer = Buffer.from(driveRes.data as ArrayBuffer);
      const disposition = action === 'preview-file' ? 'inline' : 'attachment';
      const encodedName = encodeURIComponent(fileRecord.fileName);

      res.setHeader('Content-Type', fileRecord.mimeType || 'application/octet-stream');
      res.setHeader('Content-Disposition', `${disposition}; filename*=UTF-8''${encodedName}`);
      res.setHeader('Content-Length', buffer.length.toString());
      return res.status(200).send(buffer);
    }

    if (req.method === 'POST' && action === 'download-zip') {
      const { submissionIds, fileIds, zipName } = req.body || {};
      const where: any = isAdmin ? {} : { submission: { userId: user.userId } };

      if (Array.isArray(fileIds) && fileIds.length > 0) {
        where.id = { in: fileIds.map(String) };
      } else if (Array.isArray(submissionIds) && submissionIds.length > 0) {
        where.submissionId = { in: submissionIds.map(String) };
      } else {
        return res.status(400).json({ message: 'Vui lòng chọn bài nộp hoặc tệp để tải nén .zip.' });
      }

      const files = await prisma.practiceSubmissionFile.findMany({
        where,
        include: {
          submission: {
            select: { id: true, studentName: true, className: true },
          },
        },
      });

      if (files.length === 0) {
        return res.status(404).json({ message: 'Không tìm thấy tệp nào để nén.' });
      }

      const { drive } = await getGoogleDriveClient();
      const zip = new JSZip();
      const uniqueSubmissionIds = new Set(files.map((f) => f.submission.id));
      const useSubFolders = uniqueSubmissionIds.size > 1;
      const usedPaths = new Set<string>();

      for (const f of files) {
        try {
          const driveRes = await drive.files.get(
            { fileId: f.driveFileId, alt: 'media', supportsAllDrives: true },
            { responseType: 'arraybuffer' }
          );
          const buffer = Buffer.from(driveRes.data as ArrayBuffer);

          const folderPrefix = useSubFolders
            ? `${sanitizeDriveName(f.submission.studentName, 'SinhVien')}_${sanitizeDriveName(f.submission.className, 'Lop')}/`
            : '';

          let candidatePath = `${folderPrefix}${f.fileName}`;
          let counter = 1;
          while (usedPaths.has(candidatePath)) {
            const dotIdx = f.fileName.lastIndexOf('.');
            const base = dotIdx > 0 ? f.fileName.slice(0, dotIdx) : f.fileName;
            const ext = dotIdx > 0 ? f.fileName.slice(dotIdx) : '';
            candidatePath = `${folderPrefix}${base}_${counter}${ext}`;
            counter++;
          }
          usedPaths.add(candidatePath);
          zip.file(candidatePath, buffer);
        } catch (err: any) {
          console.warn(`[PracticeZip] Bỏ qua file ${f.fileName}:`, err.message);
        }
      }

      const zipBuffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
      const safeZipName = encodeURIComponent(String(zipName || `bai-nop-thuc-hanh-${Date.now()}.zip`));

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${safeZipName}`);
      res.setHeader('Content-Length', zipBuffer.length.toString());
      return res.status(200).send(zipBuffer);
    }

    return res.status(400).json({ message: 'Action không hợp lệ.' });
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return res.status(401).json({ message: 'Vui lòng đăng nhập để sử dụng tính năng này.' });
    }
    console.error('[PracticeSubmissions API Error]:', error);
    return res.status(500).json({ message: error.message || 'Lỗi máy chủ' });
  }
}
