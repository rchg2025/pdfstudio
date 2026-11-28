#!/usr/bin/env node

/**
 * Script tự động sao lưu CSDL & Source code trực tiếp lên Google Drive.
 * Không lưu trữ bất kỳ file nén nào trên VPS để đảm bảo ổ cứng không bị đầy.
 * Chỉ giữ lại 10 bản sao lưu mới nhất trên Google Drive.
 */

import { performBackupToDrive } from './api/_lib/drive-backup.js';

async function main() {
  const args = process.argv.slice(2);
  let freq = 'daily';
  
  if (args.includes('--weekly')) freq = 'weekly';
  else if (args.includes('--monthly')) freq = 'monthly';
  else if (args.includes('--yearly')) freq = 'yearly';
  else if (args.includes('--tag')) {
    const idx = args.indexOf('--tag');
    if (idx !== -1 && args[idx + 1]) freq = args[idx + 1];
  }

  console.log(`[DriveBackupJob] Bắt đầu tiến trình sao lưu định kỳ (${freq}) lên Google Drive...`);
  const startTime = Date.now();

  try {
    const result = await performBackupToDrive({
      includeDb: true,
      includeSource: true,
      frequencyTag: freq,
      keepCount: 10
    });

    console.log(`[DriveBackupJob] ✅ Sao lưu thành công trong ${(Date.now() - startTime) / 1000}s!`);
    console.log(`- Database backup: ${result.dbFileName} (ID: ${result.dbFileId})`);
    console.log(`- Source code backup: ${result.srcFileName} (ID: ${result.srcFileId})`);
    if (result.purgedFiles && result.purgedFiles.length > 0) {
      console.log(`- Đã dọn dẹp ${result.purgedFiles.length} file cũ vượt quá giới hạn 10 bản trên Drive.`);
    }
    process.exit(0);
  } catch (err: any) {
    console.error(`[DriveBackupJob] ❌ Lỗi sao lưu lên Google Drive:`, err.message);
    process.exit(1);
  }
}

main();
