import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from './_lib/prisma.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  let alias = (req.query?.alias as string || (req as any).params?.alias || '').trim();
  
  if (!alias) {
    return res.redirect(302, '/');
  }

  // Loại bỏ dấu gạch chéo cuối nếu có
  alias = alias.replace(/\/$/, '');

  try {
    const record = await prisma.urls.findFirst({
      where: {
        alias: {
          equals: alias,
          mode: 'insensitive'
        }
      }
    });

    if (record) {
      if (record.is_active === false) {
        return res.status(410).send(`<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Liên kết tạm ngưng</title></head><body style="font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#f8fafc;color:#0f172a"><div style="text-align:center;padding:2rem;background:#fff;border-radius:16px;box-shadow:0 4px 20px rgba(0,0,0,0.06);max-width:420px"><h2 style="margin:0 0 0.75rem;color:#dc2626">Liên kết đã ngưng kích hoạt</h2><p style="margin:0 0 1.5rem;color:#475569;font-size:0.95rem">Liên kết rút gọn này hiện đang được quản trị viên tạm ngưng hoạt động.</p><a href="/" style="display:inline-block;padding:0.65rem 1.25rem;background:#1a73e8;color:#fff;text-decoration:none;border-radius:8px;font-weight:600">Về trang chủ</a></div></body></html>`);
      }

      // Tăng lượt click bất đồng bộ
      prisma.urls.update({
        where: { id: record.id },
        data: { clicks: { increment: 1 } }
      }).catch(err => console.error('Error updating clicks:', err));

      // 301 Permanent Redirect to original url
      return res.redirect(301, record.original_url);
    } else {
      // Không tự ý redirect về trang chủ nếu không tìm thấy alias, trả về 404 để caller hoặc Vercel/Express fallback
      return res.status(404).send('Not Found');
    }
  } catch (error) {
    console.error('Database error during redirect:', error);
    return res.status(500).send('Server Error');
  }
}

