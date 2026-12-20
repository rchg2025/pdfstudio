
export async function sendOtpEmail(to: string, otp: string, type: 'REGISTER' | 'RESET_PASSWORD' | 'GOOGLE_REGISTER') {
  const prismaModule = await import('./prisma.js');
  const prisma = prismaModule.prisma;

  // Fetch SMTP settings
  const settings = await prisma.setting.findMany({
    where: { key: { in: ['smtpHost', 'smtpPort', 'smtpUser', 'smtpPass'] } }
  });

  const getSetting = (k: string) => settings.find(s => s.key === k)?.value || '';
  
  const host = getSetting('smtpHost');
  const port = Number(getSetting('smtpPort')) || 587;
  const user = getSetting('smtpUser');
  const pass = getSetting('smtpPass');

  if (!host || !user || !pass) {
    throw new Error('Hệ thống chưa cấu hình Email (SMTP). Vui lòng liên hệ Quản trị viên.');
  }

  const nodemailerModule = await import('nodemailer');
  const nodemailer = nodemailerModule.default || nodemailerModule;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  const appUrl = process.env.APP_URL || 'https://tienich.ite.id.vn';
  const activateUrl = `${appUrl}/api/auth/activate?email=${encodeURIComponent(to)}&token=${encodeURIComponent(otp)}`;

  let subject = '';
  let title = '';
  let description = '';
  let showActivationButton = false;

  if (type === 'REGISTER') {
    subject = 'Mã xác nhận kích hoạt tài khoản - RCHG Studio';
    title = 'Xác Nhận Kích Hoạt Tài Khoản';
    description = 'Cảm ơn bạn đã đăng ký tài khoản tại RCHG Studio. Dưới đây là mã xác nhận (OTP) để hoàn tất kích hoạt tài khoản. Bạn cũng có thể bấm nút kích hoạt trực tiếp bên dưới:';
    showActivationButton = true;
  } else if (type === 'RESET_PASSWORD') {
    subject = 'Mã xác nhận lấy lại mật khẩu - RCHG Studio';
    title = 'Lấy Lại Mật Khẩu';
    description = 'Bạn đã yêu cầu lấy lại mật khẩu tại RCHG Studio. Dưới đây là mã xác nhận (OTP) của bạn. Nếu bạn không yêu cầu, vui lòng bỏ qua email này.';
    showActivationButton = false;
  } else if (type === 'GOOGLE_REGISTER') {
    subject = 'Xác nhận kích hoạt tài khoản đăng ký bằng Google - RCHG Studio';
    title = 'Kích Hoạt Tài Khoản Google';
    description = 'Bạn vừa đăng ký tài khoản tại RCHG Studio thông qua tài khoản Google. Để kích hoạt tài khoản trước khi cho phép đăng nhập lần đầu tiên, vui lòng nhập mã xác nhận 6 số bên dưới hoặc nhấn nút kích hoạt trực tiếp:';
    showActivationButton = true;
  }

  const html = `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; margin: 0; padding: 0; }
  .container { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); border: 1px solid #e2e8f0; }
  .header { background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); padding: 32px 24px; text-align: center; }
  .header h1 { color: #ffffff; margin: 0; font-size: 24px; letter-spacing: 0.5px; font-weight: 700; }
  .content { padding: 40px 32px; text-align: center; }
  .content p { color: #475569; font-size: 15px; line-height: 1.6; margin-top: 0; margin-bottom: 24px; text-align: left; }
  .otp-box { background: #f8fafc; border: 2px dashed #6366f1; border-radius: 12px; padding: 20px; margin: 24px 0; }
  .otp-code { font-size: 38px; font-weight: 800; color: #4f46e5; letter-spacing: 8px; margin: 0; font-family: monospace; }
  .btn-activate { display: inline-block; background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: #ffffff !important; font-weight: 700; font-size: 15px; padding: 14px 28px; border-radius: 8px; text-decoration: none; box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3); margin: 8px 0 20px; }
  .footer { background: #f8fafc; padding: 24px; text-align: center; border-top: 1px solid #e2e8f0; }
  .footer p { color: #94a3b8; font-size: 13px; margin: 0; }
</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>RCHG Studio</h1>
    </div>
    <div class="content">
      <h2 style="color: #1e293b; font-size: 20px; margin-top: 0; margin-bottom: 16px;">${title}</h2>
      <p>${description}</p>
      
      <div class="otp-box">
        <p style="text-align: center; margin-bottom: 8px; color: #64748b; font-size: 13px; font-weight: 600; text-transform: uppercase;">Mã kích hoạt của bạn (OTP)</p>
        <h1 class="otp-code">${otp}</h1>
      </div>

      ${showActivationButton ? `
      <div style="margin: 24px 0 16px; text-align: center;">
        <a href="${activateUrl}" class="btn-activate" target="_blank">
          👉 Bấm Vào Đây Để Kích Hoạt Tài Khoản
        </a>
        <div style="font-size: 12px; color: #94a3b8; margin-top: 8px;">(Hoặc nhập mã số OTP ở trên vào cửa sổ đăng ký của bạn)</div>
      </div>
      ` : ''}
      
      <p style="font-size: 13px; color: #94a3b8; text-align: center; margin-bottom: 0; margin-top: 16px;">
        Mã xác nhận này sẽ hết hạn trong vòng 15 phút. Vui lòng không chia sẻ mã này cho bất kỳ ai.
      </p>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} RCHG Studio &bull; Tiện ích giáo dục & đào tạo trực tuyến</p>
    </div>
  </div>
</body>
</html>
  `;

  await transporter.sendMail({
    from: `"RCHG Studio" <${user}>`,
    to,
    subject,
    html
  });
}

/**
 * Gửi email thông báo cho Quản trị viên (Admin) khi có người dùng mới đăng ký thành công
 */
export async function sendAdminNewUserNotification(newUser: {
  email: string;
  name?: string | null;
  role: string;
  type?: 'GOOGLE' | 'STANDARD';
}) {
  const prismaModule = await import('./prisma.js');
  const prisma = prismaModule.prisma;

  try {
    const settings = await prisma.setting.findMany({
      where: { key: { in: ['smtpHost', 'smtpPort', 'smtpUser', 'smtpPass', 'adminNotificationEmail'] } }
    });

    const getSetting = (k: string) => settings.find(s => s.key === k)?.value || '';
    
    const host = getSetting('smtpHost');
    const port = Number(getSetting('smtpPort')) || 587;
    const user = getSetting('smtpUser');
    const pass = getSetting('smtpPass');
    const adminNotificationEmail = getSetting('adminNotificationEmail');

    if (!host || !user || !pass) {
      console.warn('Bỏ qua gửi email thông báo Admin vì hệ thống chưa cấu hình SMTP.');
      return;
    }

    const adminUsers = await prisma.user.findMany({
      where: { role: 'ADMIN' },
      select: { email: true }
    });

    const recipientSet = new Set<string>();

    if (adminNotificationEmail) {
      adminNotificationEmail.split(',').map(e => e.trim()).filter(Boolean).forEach(e => recipientSet.add(e));
    }

    adminUsers.forEach(u => {
      if (u.email && u.email.includes('@')) recipientSet.add(u.email);
    });

    if (recipientSet.size === 0 && user && user.includes('@')) {
      recipientSet.add(user);
    }

    if (recipientSet.size === 0) {
      console.warn('Không tìm thấy địa chỉ email admin nào để gửi thông báo.');
      return;
    }

    const recipients = Array.from(recipientSet);

    const nodemailerModule = await import('nodemailer');
    const nodemailer = nodemailerModule.default || nodemailerModule;

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    const timeStr = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
    const methodStr = newUser.type === 'GOOGLE' ? 'Đăng ký bằng Google OAuth' : 'Đăng ký thông thường (Email & Mật khẩu)';

    const html = `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f1f5f9; margin: 0; padding: 0; }
  .container { max-width: 600px; margin: 30px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); border: 1px solid #e2e8f0; }
  .header { background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); padding: 28px 24px; text-align: center; color: #ffffff; }
  .header h1 { margin: 0; font-size: 22px; font-weight: 700; }
  .badge { display: inline-block; background: #ecfdf5; color: #047857; font-weight: 700; font-size: 13px; padding: 4px 12px; border-radius: 9999px; margin-top: 10px; border: 1px solid #a7f3d0; }
  .content { padding: 32px 28px; }
  .table { width: 100%; border-collapse: collapse; margin: 20px 0; background: #f8fafc; border-radius: 10px; overflow: hidden; border: 1px solid #e2e8f0; }
  .table td { padding: 12px 16px; font-size: 14px; border-bottom: 1px solid #e2e8f0; }
  .table tr:last-child td { border-bottom: none; }
  .label { font-weight: 600; color: #64748b; width: 35%; }
  .val { color: #1e293b; font-weight: 600; }
  .btn { display: inline-block; background: #2563eb; color: #ffffff !important; font-weight: 600; font-size: 14px; padding: 12px 24px; border-radius: 8px; text-decoration: none; margin-top: 15px; }
  .footer { background: #f8fafc; padding: 20px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🔔 Thông Báo Người Dùng Mới</h1>
      <span class="badge">Đã Kích Hoạt Thành Công</span>
    </div>
    <div class="content">
      <p style="font-size: 15px; color: #334155; margin-top: 0;">
        Kính gửi Quản trị viên, hệ thống vừa ghi nhận một tài khoản người dùng mới đã đăng ký và kích hoạt tài khoản thành công:
      </p>

      <table class="table">
        <tr>
          <td class="label">Họ và tên:</td>
          <td class="val">${newUser.name || 'Chưa cung cấp'}</td>
        </tr>
        <tr>
          <td class="label">Email:</td>
          <td class="val"><strong style="color: #2563eb;">${newUser.email}</strong></td>
        </tr>
        <tr>
          <td class="label">Hình thức:</td>
          <td class="val">${methodStr}</td>
        </tr>
        <tr>
          <td class="label">Vai trò ban đầu:</td>
          <td class="val"><span style="background: #e0e7ff; color: #4338ca; padding: 2px 8px; border-radius: 4px; font-size: 12px;">${newUser.role}</span></td>
        </tr>
        <tr>
          <td class="label">Thời gian:</td>
          <td class="val">${timeStr}</td>
        </tr>
      </table>

      <div style="text-align: center; margin-top: 24px;">
        <a href="https://tienich.ite.id.vn/admin" class="btn" target="_blank">
          Truy cập Trang Quản Trị Hệ Thống →
        </a>
      </div>
    </div>
    <div class="footer">
      Email tự động được gửi từ hệ thống RCHG Studio &bull; ${new Date().getFullYear()}
    </div>
  </div>
</body>
</html>
    `;

    await transporter.sendMail({
      from: `"RCHG Studio - Quản Trị" <${user}>`,
      to: recipients.join(', '),
      subject: `[RCHG Studio] Người dùng mới đăng ký: ${newUser.name || newUser.email}`,
      html
    });

    console.log(`Đã gửi email thông báo đăng ký người dùng mới tới admin: ${recipients.join(', ')}`);
  } catch (err: any) {
    console.error('Lỗi khi gửi email thông báo admin:', err.message);
  }
}

/**
 * Helper lấy transporter nodemailer và thông tin SMTP
 */
async function getMailTransporter() {
  const prismaModule = await import('./prisma.js');
  const prisma = prismaModule.prisma;

  const settings = await prisma.setting.findMany({
    where: { key: { in: ['smtpHost', 'smtpPort', 'smtpUser', 'smtpPass', 'adminNotificationEmail'] } }
  });

  const getSetting = (k: string) => settings.find(s => s.key === k)?.value || '';
  const host = getSetting('smtpHost');
  const port = Number(getSetting('smtpPort')) || 587;
  const user = getSetting('smtpUser');
  const pass = getSetting('smtpPass');
  const adminNotificationEmail = getSetting('adminNotificationEmail');

  if (!host || !user || !pass) return null;

  const nodemailerModule = await import('nodemailer');
  const nodemailer = nodemailerModule.default || nodemailerModule;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  return { transporter, user, adminNotificationEmail, prisma };
}

/**
 * Gửi email thông báo cho Admin khi có người dùng bấm thanh toán / tạo đơn gia hạn
 */
export async function sendNewOrderAdminNotification(order: {
  id: string;
  planTitle: string;
  planDays: number;
  amount: number;
  transferCode: string;
}, userObj: {
  email: string;
  name?: string | null;
}) {
  try {
    const mailSetup = await getMailTransporter();
    if (!mailSetup) {
      console.warn('Bỏ qua gửi thông báo đơn gia hạn: chưa cấu hình SMTP');
      return;
    }
    const { transporter, user, adminNotificationEmail, prisma } = mailSetup;

    const adminUsers = await prisma.user.findMany({
      where: { role: 'ADMIN' },
      select: { email: true }
    });

    const recipientSet = new Set<string>();
    if (adminNotificationEmail) {
      adminNotificationEmail.split(',').map((e: string) => e.trim()).filter(Boolean).forEach((e: string) => recipientSet.add(e));
    }
    adminUsers.forEach((u: { email: string }) => {
      if (u.email && u.email.includes('@')) recipientSet.add(u.email);
    });
    if (recipientSet.size === 0 && user && user.includes('@')) {
      recipientSet.add(user);
    }
    if (recipientSet.size === 0) return;

    const timeStr = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
    const formattedAmount = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(order.amount);

    const html = `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f1f5f9; margin: 0; padding: 0; }
  .container { max-width: 600px; margin: 30px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); border: 1px solid #e2e8f0; }
  .header { background: linear-gradient(135deg, #059669 0%, #10b981 100%); padding: 26px 24px; text-align: center; color: #ffffff; }
  .header h1 { margin: 0; font-size: 22px; font-weight: 700; }
  .badge { display: inline-block; background: #fef3c7; color: #b45309; font-weight: 700; font-size: 13px; padding: 4px 12px; border-radius: 9999px; margin-top: 10px; }
  .content { padding: 30px 28px; }
  .table { width: 100%; border-collapse: collapse; margin: 20px 0; background: #f8fafc; border-radius: 10px; overflow: hidden; border: 1px solid #e2e8f0; }
  .table td { padding: 12px 16px; font-size: 14px; border-bottom: 1px solid #e2e8f0; }
  .table tr:last-child td { border-bottom: none; }
  .label { font-weight: 600; color: #64748b; width: 35%; }
  .val { color: #1e293b; font-weight: 600; }
  .code { font-family: monospace; font-size: 16px; color: #dc2626; font-weight: 800; background: #fee2e2; padding: 2px 8px; border-radius: 4px; }
  .btn { display: inline-block; background: #059669; color: #ffffff !important; font-weight: 600; font-size: 14px; padding: 12px 24px; border-radius: 8px; text-decoration: none; margin-top: 15px; }
  .footer { background: #f8fafc; padding: 20px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>💰 Yêu Cầu Gia Hạn Gói Mới</h1>
      <span class="badge">Đang chờ xác nhận chuyển khoản</span>
    </div>
    <div class="content">
      <p style="font-size: 15px; color: #334155; margin-top: 0;">
        Kính gửi Quản trị viên, vừa có một yêu cầu gia hạn dịch vụ từ người dùng:
      </p>

      <table class="table">
        <tr>
          <td class="label">Người dùng:</td>
          <td class="val">${userObj.name ? `${userObj.name} (${userObj.email})` : userObj.email}</td>
        </tr>
        <tr>
          <td class="label">Gói đăng ký:</td>
          <td class="val"><strong style="color: #2563eb;">${order.planTitle}</strong></td>
        </tr>
        <tr>
          <td class="label">Số tiền:</td>
          <td class="val"><strong style="color: #059669; font-size: 16px;">${formattedAmount}</strong></td>
        </tr>
        <tr>
          <td class="label">Mã nội dung CK:</td>
          <td class="val"><span class="code">${order.transferCode}</span></td>
        </tr>
        <tr>
          <td class="label">Thời gian tạo:</td>
          <td class="val">${timeStr}</td>
        </tr>
      </table>

      <div style="text-align: center; margin-top: 24px;">
        <a href="https://tienich.ite.id.vn/admin" class="btn" target="_blank">
          Kiểm tra & Phê duyệt tại Trang Quản Trị →
        </a>
      </div>
    </div>
    <div class="footer">
      RCHG Studio &bull; Thông báo đơn gia hạn tự động
    </div>
  </div>
</body>
</html>
    `;

    await transporter.sendMail({
      from: `"RCHG Studio - Thông Báo Đơn Hàng" <${user}>`,
      to: Array.from(recipientSet).join(', '),
      subject: `[RCHG Studio] Yêu cầu gia hạn mới: ${order.transferCode} - ${order.planTitle} (${userObj.email})`,
      html
    });
  } catch (err: any) {
    console.error('Lỗi khi gửi email thông báo đơn gia hạn mới tới admin:', err.message);
  }
}

/**
 * Gửi email cho người dùng khi Quản trị viên đã duyệt gia hạn thành công
 */
export async function sendSubscriptionSuccessEmail(userObj: {
  email: string;
  name?: string | null;
}, planTitle: string, expiresAt: Date | null, isLifetime: boolean) {
  try {
    const mailSetup = await getMailTransporter();
    if (!mailSetup) return;
    const { transporter, user } = mailSetup;

    const expiresStr = isLifetime 
      ? 'Vĩnh viễn (Trọn đời)' 
      : (expiresAt ? new Date(expiresAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'Không giới hạn');

    const html = `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f1f5f9; margin: 0; padding: 0; }
  .container { max-width: 600px; margin: 30px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); border: 1px solid #e2e8f0; }
  .header { background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%); padding: 32px 24px; text-align: center; color: #ffffff; }
  .header h1 { margin: 0; font-size: 24px; font-weight: 700; }
  .badge { display: inline-block; background: #ecfdf5; color: #047857; font-weight: 700; font-size: 13px; padding: 4px 14px; border-radius: 9999px; margin-top: 10px; }
  .content { padding: 32px 28px; }
  .table { width: 100%; border-collapse: collapse; margin: 20px 0; background: #f8fafc; border-radius: 10px; overflow: hidden; border: 1px solid #e2e8f0; }
  .table td { padding: 12px 16px; font-size: 14px; border-bottom: 1px solid #e2e8f0; }
  .table tr:last-child td { border-bottom: none; }
  .label { font-weight: 600; color: #64748b; width: 35%; }
  .val { color: #1e293b; font-weight: 600; }
  .btn { display: inline-block; background: #2563eb; color: #ffffff !important; font-weight: 700; font-size: 15px; padding: 14px 28px; border-radius: 8px; text-decoration: none; margin-top: 15px; }
  .footer { background: #f8fafc; padding: 20px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎉 Gia Hạn Thành Công!</h1>
      <span class="badge">Đã Kích Hoạt Tài Khoản</span>
    </div>
    <div class="content">
      <p style="font-size: 15px; color: #334155; margin-top: 0;">
        Xin chào <strong>${userObj.name || userObj.email}</strong>,
      </p>
      <p style="font-size: 15px; color: #334155; line-height: 1.6;">
        Hệ thống RCHG Studio đã nhận được chuyển khoản và Quản trị viên đã kích hoạt thành công gói dịch vụ cho tài khoản của bạn.
      </p>

      <table class="table">
        <tr>
          <td class="label">Tài khoản:</td>
          <td class="val">${userObj.email}</td>
        </tr>
        <tr>
          <td class="label">Gói kích hoạt:</td>
          <td class="val"><strong style="color: #2563eb;">${planTitle}</strong></td>
        </tr>
        <tr>
          <td class="label">Thời hạn sử dụng:</td>
          <td class="val"><strong style="color: #059669; font-size: 16px;">${expiresStr}</strong></td>
        </tr>
      </table>

      <p style="font-size: 14px; color: #475569; line-height: 1.6;">
        Bạn hiện có thể đăng nhập và truy cập toàn bộ các công cụ số, tiện ích giảng dạy, thi trắc nghiệm và tải dữ liệu không giới hạn.
      </p>

      <div style="text-align: center; margin-top: 24px;">
        <a href="https://tienich.ite.id.vn/dashboard" class="btn" target="_blank">
          Trải Nghiệm Tiện Ích Ngay →
        </a>
      </div>
    </div>
    <div class="footer">
      Cảm ơn bạn đã đồng hành cùng RCHG Studio &bull; Chúc bạn làm việc & giảng dạy hiệu quả!
    </div>
  </div>
</body>
</html>
    `;

    await transporter.sendMail({
      from: `"RCHG Studio" <${user}>`,
      to: userObj.email,
      subject: `[RCHG Studio] Kích hoạt gia hạn thành công - Gói ${planTitle}`,
      html
    });
  } catch (err: any) {
    console.error('Lỗi khi gửi email thông báo gia hạn thành công:', err.message);
  }
}

export type ExpirationEmailStage = 'expired_0d' | 'expired_5d' | 'deleted_7d';

/**
 * Gửi email cảnh báo hết hạn (0 ngày), cảnh báo xóa sau 5 ngày, hoặc thông báo đã xóa vĩnh viễn sau 7 ngày
 */
export async function sendExpirationLifecycleEmail(
  userObj: {
    email: string;
    name?: string | null;
  },
  stage: ExpirationEmailStage,
  expiresAt: Date | null
): Promise<boolean> {
  try {
    const mailSetup = await getMailTransporter();
    if (!mailSetup) return false;
    const { transporter, user } = mailSetup;

    const expiresDateStr = expiresAt ? new Date(expiresAt).toLocaleDateString('vi-VN') : '';
    const deleteDateStr = expiresAt
      ? new Date(new Date(expiresAt).getTime() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString('vi-VN')
      : '';

    let title = '';
    let headerGradient = 'linear-gradient(135deg, #b91c1c 0%, #dc2626 100%)';
    let headline = '';
    let alertColor = '#dc2626';
    let alertBg = '#fef2f2';
    let bodyParagraph = '';
    let dataWarningBox = '';
    let ctaHref = 'https://tienich.ite.id.vn/dashboard';
    let ctaText = '👉 Gia Hạn Thời Gian Sử Dụng Ngay';

    if (stage === 'expired_0d') {
      title = 'Tài Khoản Đã Hết Hạn & Cảnh Báo Xóa Sau 7 Ngày';
      headline = `Thời hạn sử dụng tài khoản của bạn tại RCHG Studio đã kết thúc vào ngày ${expiresDateStr}.`;
      bodyParagraph =
        'Tài khoản của bạn hiện đã tạm ngừng quyền truy cập các dịch vụ nâng cao. Nếu bạn không thực hiện gia hạn trong vòng <strong>7 ngày</strong> (đến hết ngày <strong>' +
        deleteDateStr +
        '</strong>), hệ thống sẽ tự động xóa vĩnh viễn tài khoản của bạn.';
      dataWarningBox =
        '⚠️ <strong>Lưu ý quan trọng về dữ liệu:</strong> Khi tài khoản bị xóa vĩnh viễn, toàn bộ dữ liệu bạn đã tạo trên các ứng dụng liên quan (Đề thi trắc nghiệm, Đề cương & Soạn đề AI, Điểm danh QR, Bảng vinh danh, Đấu trường Live, Khung hình & Ghép ảnh, Hỏi đáp PDF AI, Link rút gọn QR...) sẽ <strong>không còn được lưu trữ trên hệ thống</strong> và không thể khôi phục.';
    } else if (stage === 'expired_5d') {
      title = 'Cảnh Báo Khẩn: Còn 2 Ngày Trước Khi Xóa Tài Khoản Vĩnh Viễn';
      headerGradient = 'linear-gradient(135deg, #991b1b 0%, #dc2626 100%)';
      headline = `Tài khoản của bạn đã hết hạn từ ngày ${expiresDateStr} (đã quá 5 ngày chưa gia hạn).`;
      bodyParagraph =
        'Chỉ còn <strong>2 ngày</strong> nữa (dự kiến ngày <strong>' +
        deleteDateStr +
        '</strong>), hệ thống sẽ tiến hành <strong>xóa vĩnh viễn tài khoản</strong> của bạn do quá thời hạn gia hạn quy định.';
      dataWarningBox =
        '🚨 <strong>Cảnh báo mất dữ liệu vĩnh viễn:</strong> Ngay khi tài khoản bị xóa, mọi dữ liệu thuộc các ứng dụng liên quan (Đề thi trắc nghiệm, Đề cương & Soạn đề AI, Điểm danh QR, Bảng vinh danh, Đấu trường Live, Khung hình & Ghép ảnh, Hỏi đáp PDF AI, Link rút gọn QR...) sẽ <strong>bị xóa sạch và không còn được lưu trữ trên hệ thống</strong>. Vui lòng gia hạn ngay hôm nay để giữ nguyên toàn bộ dữ liệu.';
    } else {
      title = 'Thông Báo Tài Khoản Đã Bị Xóa Vĩnh Viễn';
      headerGradient = 'linear-gradient(135deg, #334155 0%, #0f172a 100%)';
      alertColor = '#991b1b';
      alertBg = '#fef2f2';
      headline = `Tài khoản ${userObj.email} đã quá hạn 7 ngày (hết hạn từ ${expiresDateStr}) và đã bị xóa vĩnh viễn khỏi hệ thống RCHG Studio.`;
      bodyParagraph =
        'Theo chính sách lưu trữ tài khoản quá hạn, tài khoản của bạn đã được gỡ bỏ hoàn toàn khỏi hệ thống do không phát sinh gia hạn sau 7 ngày kể từ ngày hết hạn.';
      dataWarningBox =
        '🗑️ <strong>Thông tin dữ liệu liên quan:</strong> Cùng với việc xóa tài khoản, toàn bộ dữ liệu ở các ứng dụng liên quan (Đề thi trắc nghiệm, Đề cương & Soạn đề AI, Điểm danh QR, Bảng vinh danh, Đấu trường Live, Khung hình & Ghép ảnh, Hỏi đáp PDF AI, Link rút gọn QR...) <strong>không còn được lưu trữ trên hệ thống</strong>. Nếu có nhu cầu sử dụng lại trong tương lai, bạn vui lòng đăng ký tài khoản mới.';
      ctaHref = 'https://tienich.ite.id.vn/register';
      ctaText = '✨ Đăng Ký Tài Khoản Mới Tại RCHG Studio';
    }

    const html = `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f1f5f9; margin: 0; padding: 0; }
  .container { max-width: 600px; margin: 30px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); border: 1px solid #e2e8f0; }
  .header { background: ${headerGradient}; padding: 28px 24px; text-align: center; color: #ffffff; }
  .header h1 { margin: 0; font-size: 21px; font-weight: 700; line-height: 1.35; }
  .content { padding: 30px 28px; }
  .alert-box { background: ${alertBg}; border: 1.5px solid ${alertColor}; border-radius: 10px; padding: 16px; color: ${alertColor}; font-weight: 600; font-size: 14px; margin: 18px 0; line-height: 1.55; }
  .warning-box { background: #fff7ed; border: 1px solid #fdba74; border-radius: 10px; padding: 15px 16px; color: #9a3412; font-size: 13.5px; line-height: 1.6; margin: 18px 0; }
  .btn { display: inline-block; background: ${stage === 'deleted_7d' ? '#0f172a' : '#2563eb'}; color: #ffffff !important; font-weight: 700; font-size: 15px; padding: 14px 28px; border-radius: 8px; text-decoration: none; margin-top: 12px; }
  .footer { background: #f8fafc; padding: 20px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${stage === 'deleted_7d' ? '🗑️' : '⏰'} ${title}</h1>
    </div>
    <div class="content">
      <p style="font-size: 15px; color: #334155; margin-top: 0;">
        Xin chào <strong>${userObj.name || userObj.email}</strong>,
      </p>

      <div class="alert-box">
        ${headline}
      </div>

      <p style="font-size: 14px; color: #475569; line-height: 1.65;">
        ${bodyParagraph}
      </p>

      <div class="warning-box">
        ${dataWarningBox}
      </div>

      <div style="text-align: center; margin-top: 24px;">
        <a href="${ctaHref}" class="btn" target="_blank">
          ${ctaText}
        </a>
      </div>
    </div>
    <div class="footer">
      RCHG Studio &bull; Hỗ trợ tận tâm & liên tục
    </div>
  </div>
</body>
</html>
    `;

    await transporter.sendMail({
      from: `"RCHG Studio" <${user}>`,
      to: userObj.email,
      subject: `[RCHG Studio] ${title}`,
      html
    });
    return true;
  } catch (err: any) {
    console.error(`Lỗi khi gửi email vòng đời hết hạn (${stage}):`, err.message);
    return false;
  }
}

