import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from './prisma.js';

function renderStatusHtml(title: string, message: string) {
  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${title}</title>
</head>
<body style="font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#f8fafc;color:#0f172a;padding:1rem;">
  <div style="text-align:center;padding:2rem;background:#fff;border-radius:16px;box-shadow:0 4px 20px rgba(0,0,0,0.06);max-width:420px;width:100%;border:1px solid #e2e8f0;">
    <div style="width:48px;height:48px;border-radius:12px;background:#fef2f2;color:#dc2626;display:inline-flex;align-items:center;justify-content:center;font-size:1.4rem;margin-bottom:1rem;">🔒</div>
    <h2 style="margin:0 0 0.6rem;color:#dc2626;font-size:1.25rem;">${title}</h2>
    <p style="margin:0 0 1.5rem;color:#475569;font-size:0.95rem;line-height:1.5;">${message}</p>
    <a href="/" style="display:inline-block;padding:0.65rem 1.35rem;background:#1a73e8;color:#fff;text-decoration:none;border-radius:10px;font-weight:600;font-size:0.9rem;">Về trang chủ</a>
  </div>
</body>
</html>`;
}

function renderPasswordPromptHtml(alias: string, hasError: boolean) {
  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Liên kết được bảo vệ bằng mật khẩu</title>
</head>
<body style="font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#f1f5f9;color:#0f172a;padding:1rem;">
  <form method="POST" action="/${encodeURIComponent(alias)}" style="padding:2rem;background:#fff;border-radius:16px;box-shadow:0 10px 30px rgba(15,23,42,0.08);max-width:400px;width:100%;border:1px solid #e2e8f0;">
    <div style="text-align:center;margin-bottom:1.25rem;">
      <div style="width:48px;height:48px;border-radius:12px;background:#e8f0fe;color:#1a73e8;display:inline-flex;align-items:center;justify-content:center;font-size:1.4rem;margin-bottom:0.75rem;">🔐</div>
      <h2 style="margin:0 0 0.35rem;font-size:1.2rem;color:#0f172a;">Nhập mật khẩu để truy cập</h2>
      <p style="margin:0;color:#64748b;font-size:0.875rem;">Liên kết <strong>/${alias}</strong> yêu cầu mật khẩu bảo vệ.</p>
    </div>
    ${hasError ? '<div style="margin-bottom:1rem;padding:0.65rem 0.85rem;background:#fef2f2;color:#dc2626;border:1px solid #fecaca;border-radius:8px;font-size:0.85rem;font-weight:600;text-align:center;">Mật khẩu không chính xác, vui lòng thử lại.</div>' : ''}
    <input type="password" name="pwd" placeholder="Nhập mật khẩu..." autofocus required style="width:100%;box-sizing:border-box;padding:0.75rem 1rem;border:1px solid #cbd5e1;border-radius:10px;font-size:0.95rem;outline:none;margin-bottom:1rem;" />
    <button type="submit" style="width:100%;padding:0.75rem;background:#1a73e8;color:#fff;border:none;border-radius:10px;font-weight:600;font-size:0.95rem;cursor:pointer;">Mở Liên Kết</button>
  </form>
</body>
</html>`;
}

/**
 * Xử lý chuyển hướng link rút gọn kèm kiểm tra:
 * 1. Trạng thái kích hoạt (is_active)
 * 2. Thời hạn hiệu lực (expires_at) — tự động ngưng kích hoạt nếu quá hạn
 * 3. Mật khẩu bảo vệ (password)
 */
export async function resolveShortlinkRedirect(
  req: VercelRequest | any,
  res: VercelResponse | any,
  rawAlias: string
): Promise<boolean> {
  const alias = rawAlias.trim().replace(/\/$/, '');
  if (!alias) return false;

  const record = await prisma.urls.findFirst({
    where: {
      alias: {
        equals: alias,
        mode: 'insensitive'
      }
    }
  });

  if (!record || !record.original_url) {
    return false;
  }

  // 1. Kiểm tra hết hạn hiệu lực -> tự động ngưng kích hoạt vào DB
  if (record.expires_at && new Date() > new Date(record.expires_at)) {
    if (record.is_active !== false) {
      await prisma.urls.update({
        where: { id: record.id },
        data: { is_active: false }
      }).catch(err => console.error('Error auto-deactivating expired URL:', err));
    }
    res.status(410).send(renderStatusHtml(
      'Liên kết đã hết hạn hiệu lực',
      'Liên kết rút gọn này đã hết thời gian sử dụng và được tự động ngưng kích hoạt.'
    ));
    return true;
  }

  // 2. Kiểm tra trạng thái kích hoạt thủ công
  if (record.is_active === false) {
    res.status(410).send(renderStatusHtml(
      'Liên kết đã ngưng kích hoạt',
      'Liên kết rút gọn này hiện đang được quản trị viên tạm ngưng hoạt động.'
    ));
    return true;
  }

  // 3. Kiểm tra mật khẩu bảo vệ nếu có
  if (record.password && record.password.trim() !== '') {
    const submittedPwd = (req.body?.pwd ?? req.query?.pwd ?? '') as string;
    if (!submittedPwd || submittedPwd !== record.password) {
      const hasError = req.method === 'POST' || Boolean(req.query?.pwd);
      res.status(hasError ? 401 : 200).send(renderPasswordPromptHtml(record.alias, hasError));
      return true;
    }
  }

  // 4. Tăng clicks bất đồng bộ và chuyển hướng (302 để tôn trọng bật/tắt & mật khẩu tức thì)
  prisma.urls.update({
    where: { id: record.id },
    data: { clicks: { increment: 1 } }
  }).catch(err => console.error('Error updating clicks:', err));

  res.redirect(302, record.original_url);
  return true;
}
