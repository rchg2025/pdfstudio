import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { getUserFromRequest } from '../_lib/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { originalUrl, expiresAt, password } = req.body;
  let { customAlias } = req.body;

  if (!originalUrl) {
    return res.status(400).json({ error: 'Thiếu tham số originalUrl' });
  }

  if (!customAlias || customAlias.trim() === '') {
    // Tự động tạo alias ngẫu nhiên 6 ký tự
    customAlias = Math.random().toString(36).substring(2, 8);
  } else {
    customAlias = customAlias.trim();
  }
  
  // Basic URL validation
  try {
    new URL(originalUrl);
  } catch (e) {
    return res.status(400).json({ error: 'URL không hợp lệ' });
  }

  try {
    // Check if alias exists
    const existing = await prisma.urls.findFirst({
      where: {
        alias: {
          equals: customAlias,
          mode: 'insensitive'
        }
      }
    });

    if (existing) {
      return res.status(409).json({ error: 'Đuôi tùy chỉnh này đã tồn tại, vui lòng chọn tên khác.' });
    }

    let parsedExpiresAt: Date | null = null;
    if (expiresAt && typeof expiresAt === 'string' && expiresAt.trim()) {
      const dateStr = expiresAt.trim().length === 10 ? `${expiresAt.trim()}T23:59:59+07:00` : expiresAt.trim();
      const d = new Date(dateStr);
      if (!isNaN(d.getTime())) parsedExpiresAt = d;
    }

    const cleanPassword = password && typeof password === 'string' && password.trim() ? password.trim() : null;

    const currentUser = getUserFromRequest(req);

    // Insert new URL
    await prisma.urls.create({
      data: {
        user_id: currentUser?.userId || null,
        original_url: originalUrl,
        alias: customAlias,
        expires_at: parsedExpiresAt,
        password: cleanPassword
      }
    });
    
    return res.status(200).json({ success: true, alias: customAlias });
  } catch (error: any) {
    console.error('Database error:', error);
    return res.status(500).json({ error: 'Lỗi hệ thống khi lưu URL' });
  }
}
