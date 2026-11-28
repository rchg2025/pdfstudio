import { google } from 'googleapis';
import { exec } from 'child_process';
import util from 'util';
import fs from 'fs';
import path from 'path';
import { prisma } from './prisma.js';

const execPromise = util.promisify(exec);

export interface BackupDriveConfig {
  folderId: string;
  credentials: any;
}

export interface BackupResult {
  success: boolean;
  dbFileName?: string;
  dbFileId?: string;
  srcFileName?: string;
  srcFileId?: string;
  purgedFiles?: string[];
  error?: string;
}

export async function getGoogleDriveClient(): Promise<{ drive: any; folderId: string }> {
  const settings = await prisma.setting.findMany({
    where: {
      key: { in: ['googleDriveFolderId', 'googleDriveServiceJson'] }
    }
  });

  const folderId = settings.find(s => s.key === 'googleDriveFolderId')?.value?.trim();
  const serviceJson = settings.find(s => s.key === 'googleDriveServiceJson')?.value?.trim();

  if (!folderId || !serviceJson) {
    throw new Error('Chưa cấu hình Google Drive Folder ID hoặc Service Account JSON trong Cấu hình hệ thống');
  }

  let credentials;
  try {
    credentials = JSON.parse(serviceJson);
  } catch (err) {
    throw new Error('Định dạng JSON của Google Service Account không hợp lệ');
  }

  const authClient = new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/drive.file', 'https://www.googleapis.com/auth/drive'],
  });

  const drive = google.drive({ version: 'v3', auth: authClient });
  return { drive, folderId };
}

/**
 * Tạo backup database PostgreSQL cục bộ hoặc mã nguồn và tải thẳng lên Google Drive.
 * Không lưu trữ lại bất kỳ file nào trên VPS (xóa file tạm ngay sau khi tải lên).
 */
export async function performBackupToDrive(options: {
  includeDb?: boolean;
  includeSource?: boolean;
  frequencyTag?: string; // 'daily' | 'weekly' | 'monthly' | 'yearly' | 'manual'
  keepCount?: number; // Số lượng bản sao lưu giữ lại trên Drive (mặc định 10)
}): Promise<BackupResult> {
  const { includeDb = true, includeSource = true, frequencyTag = 'manual', keepCount = 10 } = options;
  const { drive, folderId } = await getGoogleDriveClient();

  const now = new Date();
  const dateStr = now.toISOString().replace(/[:.]/g, '-');
  const tempDir = '/tmp';
  const createdTempFiles: string[] = [];

  let dbFileName = '';
  let dbFileId = '';
  let srcFileName = '';
  let srcFileId = '';
  const purgedFiles: string[] = [];

  try {
    // 1. SAO LƯU DATABASE (pg_dump)
    if (includeDb) {
      dbFileName = `db_pdfstudio_${frequencyTag}_${dateStr}.sql.gz`;
      const dbTempPath = path.join(tempDir, dbFileName);
      createdTempFiles.push(dbTempPath);

      const dbUrl = process.env.DATABASE_URL || 'postgresql://pdfstudio:Nsg%402026@127.0.0.1:5432/pdfstudio';
      const dumpCmd = `pg_dump "${dbUrl}" | gzip > "${dbTempPath}"`;
      await execPromise(dumpCmd);

      // Upload lên Google Drive
      const media = {
        mimeType: 'application/gzip',
        body: fs.createReadStream(dbTempPath),
      };

      const driveRes = await drive.files.create({
        requestBody: {
          name: dbFileName,
          parents: [folderId],
          description: `Bản sao lưu CSDL pdfstudio (${frequencyTag}) lúc ${now.toLocaleString('vi-VN')}`,
        },
        media,
        fields: 'id, name, size',
        supportsAllDrives: true,
      });

      dbFileId = driveRes.data.id;
    }

    // 2. SAO LƯU MÃ NGUỒN (Toàn bộ source code cốt lõi, loại bỏ node_modules, .git, dist)
    if (includeSource) {
      srcFileName = `source_pdfstudio_${frequencyTag}_${dateStr}.tar.gz`;
      const srcTempPath = path.join(tempDir, srcFileName);
      createdTempFiles.push(srcTempPath);

      // Thư mục mã nguồn trên VPS hoặc local
      const appRoot = process.cwd();
      const tarCmd = `tar --exclude='node_modules' --exclude='.git' --exclude='dist' --exclude='public/download' -czf "${srcTempPath}" -C "${appRoot}" .`;
      await execPromise(tarCmd);

      // Upload lên Google Drive
      const media = {
        mimeType: 'application/gzip',
        body: fs.createReadStream(srcTempPath),
      };

      const driveRes = await drive.files.create({
        requestBody: {
          name: srcFileName,
          parents: [folderId],
          description: `Bản sao lưu mã nguồn pdfstudio (${frequencyTag}) lúc ${now.toLocaleString('vi-VN')}`,
        },
        media,
        fields: 'id, name, size',
        supportsAllDrives: true,
      });

      srcFileId = driveRes.data.id;
    }

    // 3. DỌN DẸP TRÊN GOOGLE DRIVE: CHỈ GIỮ LẠI 10 BẢN MỚI NHẤT
    try {
      // Tìm danh sách file backup trong folder
      const listRes = await drive.files.list({
        q: `'${folderId}' in parents and trashed = false and (name contains 'db_pdfstudio_' or name contains 'source_pdfstudio_')`,
        fields: 'files(id, name, createdTime, size)',
        orderBy: 'createdTime desc',
        pageSize: 100,
        supportsAllDrives: true,
        includeItemsFromAllDrives: true,
      });

      const files = listRes.data.files || [];
      const dbFiles = files.filter((f: any) => f.name?.startsWith('db_pdfstudio_'));
      const srcFiles = files.filter((f: any) => f.name?.startsWith('source_pdfstudio_'));

      // Xóa các bản vượt quá keepCount
      if (dbFiles.length > keepCount) {
        const toDeleteDb = dbFiles.slice(keepCount);
        for (const file of toDeleteDb) {
          await drive.files.delete({ fileId: file.id, supportsAllDrives: true }).catch(() => {});
          purgedFiles.push(file.name);
        }
      }

      if (srcFiles.length > keepCount) {
        const toDeleteSrc = srcFiles.slice(keepCount);
        for (const file of toDeleteSrc) {
          await drive.files.delete({ fileId: file.id, supportsAllDrives: true }).catch(() => {});
          purgedFiles.push(file.name);
        }
      }
    } catch (cleanErr: any) {
      console.warn('Cảnh báo khi dọn dẹp file cũ trên Drive:', cleanErr.message);
    }

    // Lưu lại lịch sử lần sao lưu thành công vào Setting
    await prisma.setting.upsert({
      where: { key: 'lastDriveBackupInfo' },
      update: {
        value: JSON.stringify({
          time: now.toISOString(),
          frequencyTag,
          dbFileName,
          dbFileId,
          srcFileName,
          srcFileId,
          purgedCount: purgedFiles.length
        })
      },
      create: {
        key: 'lastDriveBackupInfo',
        value: JSON.stringify({
          time: now.toISOString(),
          frequencyTag,
          dbFileName,
          dbFileId,
          srcFileName,
          srcFileId,
          purgedCount: purgedFiles.length
        })
      }
    });

    return {
      success: true,
      dbFileName,
      dbFileId,
      srcFileName,
      srcFileId,
      purgedFiles,
    };
  } finally {
    // 4. LUÔN LUÔN XÓA TẤT CẢ TỆP TẠM TRÊN VPS ĐỂ KHÔNG TĂNG DUNG LƯỢNG Ổ CỨNG
    for (const f of createdTempFiles) {
      try {
        if (fs.existsSync(f)) {
          fs.unlinkSync(f);
        }
      } catch (e: any) {
        console.warn(`Lỗi khi xóa file tạm ${f}:`, e.message);
      }
    }
  }
}

/**
 * Lấy danh sách các file backup hiện có trên Google Drive
 */
export async function listDriveBackups() {
  const { drive, folderId } = await getGoogleDriveClient();
  const listRes = await drive.files.list({
    q: `'${folderId}' in parents and trashed = false and (name contains 'db_pdfstudio_' or name contains 'source_pdfstudio_')`,
    fields: 'files(id, name, createdTime, size, webViewLink, webContentLink)',
    orderBy: 'createdTime desc',
    pageSize: 50,
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  });

  return listRes.data.files || [];
}

/**
 * Khôi phục CSDL từ một file backup trên Google Drive về PostgreSQL nội bộ
 */
export async function restoreDatabaseFromDrive(fileId: string): Promise<{ success: boolean; message: string }> {
  const { drive } = await getGoogleDriveClient();
  const tempPath = `/tmp/restore_${Date.now()}.sql.gz`;
  const dest = fs.createWriteStream(tempPath);

  try {
    // 1. Tải file từ Google Drive về /tmp
    const response = await drive.files.get(
      { fileId, alt: 'media', supportsAllDrives: true },
      { responseType: 'stream' }
    );

    await new Promise((resolve, reject) => {
      response.data
        .pipe(dest)
        .on('finish', () => resolve(true))
        .on('error', reject);
    });

    // 2. Chạy giải nén và nạp trực tiếp vào PostgreSQL nội bộ
    const dbUrl = process.env.DATABASE_URL || 'postgresql://pdfstudio:Nsg%402026@127.0.0.1:5432/pdfstudio';
    const restoreCmd = `gunzip -c "${tempPath}" | psql "${dbUrl}"`;
    await execPromise(restoreCmd);

    return {
      success: true,
      message: 'Khôi phục cơ sở dữ liệu thành công từ Google Drive!'
    };
  } finally {
    // 3. Xóa ngay file tạm sau khi nạp xong để không tốn dung lượng VPS
    if (fs.existsSync(tempPath)) {
      try { fs.unlinkSync(tempPath); } catch {}
    }
  }
}

