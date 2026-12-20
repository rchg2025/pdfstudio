import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Link2, Copy, Download, Check, AlertCircle, Loader2, ArrowRight,
  Palette, Maximize, Calendar, Lock, Eye, EyeOff, ChevronDown, ChevronUp,
  QrCode, ExternalLink, FolderKanban
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import './QrLink.css';

export default function QrLink() {
  const { user, token } = useAuth();

  const [originalUrl, setOriginalUrl] = useState('');
  const [shortenedUrl, setShortenedUrl] = useState('');
  const [createdMeta, setCreatedMeta] = useState<{ expiresAt?: string; hasPassword?: boolean } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  // Đuôi link, thời hạn & mật khẩu
  const [customAlias, setCustomAlias] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [expiresAt, setExpiresAt] = useState('');
  const [linkPassword, setLinkPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  // Tùy chỉnh QR
  const [qrColor, setQrColor] = useState('#000000');
  const [qrMargin, setQrMargin] = useState(2);

  const handleAliasChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value;
    val = val.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    val = val.replace(/đ/g, 'd').replace(/Đ/g, 'D');
    val = val.replace(/[\s-]/g, '_');
    val = val.replace(/[^a-zA-Z0-9_]/g, '');
    setCustomAlias(val.toLowerCase());
  };

  const handleShorten = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setShortenedUrl('');
    setCreatedMeta(null);
    setIsCopied(false);

    let urlToProcess = originalUrl.trim();
    if (!urlToProcess) {
      setError('Vui lòng nhập một đường liên kết.');
      return;
    }

    if (!urlToProcess.startsWith('http://') && !urlToProcess.startsWith('https://')) {
      urlToProcess = 'https://' + urlToProcess;
    }

    try {
      new URL(urlToProcess);
    } catch {
      setError('Đường liên kết không hợp lệ. Vui lòng kiểm tra lại.');
      return;
    }

    setIsLoading(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch('/api/utils/shorten', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          originalUrl: urlToProcess,
          customAlias: customAlias.trim(),
          expiresAt: expiresAt || undefined,
          password: linkPassword.trim() || undefined
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setShortenedUrl(`${window.location.origin}/${data.alias}`);
        setCreatedMeta({
          expiresAt: expiresAt || undefined,
          hasPassword: Boolean(linkPassword.trim())
        });
      } else {
        setError(data.error || 'Lỗi khi tạo link rút gọn. Vui lòng thử lại.');
      }
    } catch (err) {
      setError('Đã xảy ra lỗi kết nối. Vui lòng thử lại sau.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!shortenedUrl) return;
    navigator.clipboard.writeText(shortenedUrl).catch(() => {});
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleDownloadQr = async () => {
    if (!shortenedUrl) return;
    setIsDownloading(true);
    try {
      const qrImageUrl = `https://quickchart.io/qr?text=${encodeURIComponent(shortenedUrl)}&size=500&margin=${qrMargin}&dark=${qrColor.replace('#', '')}&light=ffffff`;
      const response = await fetch(qrImageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `qr-${shortenedUrl.split('/').pop() || 'code'}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Lỗi tải mã QR:', err);
      setError('Không thể tải xuống mã QR. Vui lòng thử lại.');
    } finally {
      setIsDownloading(false);
    }
  };

  const qrPreviewSrc = shortenedUrl
    ? `https://quickchart.io/qr?text=${encodeURIComponent(shortenedUrl)}&size=240&margin=${qrMargin}&dark=${qrColor.replace('#', '')}&light=ffffff`
    : '';

  return (
    <div className="qr-link-page">
      <div className="qr-link-header">
        <div className="qr-header-title-wrap">
          <div className="qr-header-badge">
            <Link2 size={24} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
              Rút Gọn Link & Tạo Mã QR
            </h1>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              Tạo liên kết ngắn gọn có bảo mật mật khẩu, đặt thời hạn hiệu lực và tải mã QR sắc nét.
            </p>
          </div>
        </div>

        {user && (
          <Link
            to="/dashboard"
            className="btn"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.55rem 1rem',
              borderRadius: '999px',
              background: '#e8f0fe',
              color: '#1967d2',
              fontWeight: 600,
              fontSize: '0.85rem',
              textDecoration: 'none'
            }}
          >
            <FolderKanban size={16} /> Quản lý link đã tạo
          </Link>
        )}
      </div>

      <div className="qr-link-grid">
        {/* Cột trái: Nhập liệu & Kết quả Link */}
        <div className="qr-panel">
          <form onSubmit={handleShorten}>
            <div className="qr-field-label">
              <span>Liên kết gốc cần rút gọn</span>
              {originalUrl && (
                <button
                  type="button"
                  onClick={() => setOriginalUrl('')}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.78rem', cursor: 'pointer' }}
                >
                  Xóa
                </button>
              )}
            </div>
            <div className="qr-input-box">
              <span className="qr-input-icon"><Link2 size={18} /></span>
              <input
                type="text"
                value={originalUrl}
                onChange={(e) => setOriginalUrl(e.target.value)}
                placeholder="https://example.com/duong-dan-rat-dai..."
                className="qr-clean-input"
              />
            </div>

            <div className="qr-field-label">
              <span>Đuôi link tùy chỉnh (Không bắt buộc)</span>
            </div>
            <div className="qr-input-box">
              <span className="qr-domain-prefix">
                {typeof window !== 'undefined' ? `${window.location.hostname}/` : 'tienich.ite.id.vn/'}
              </span>
              <input
                type="text"
                value={customAlias}
                onChange={handleAliasChange}
                placeholder="vi_du_su_kien_2026"
                className="qr-clean-input"
              />
            </div>

            <button
              type="button"
              className="qr-advanced-toggle"
              onClick={() => setShowAdvanced(!showAdvanced)}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <Lock size={15} />
                Tùy chọn thời hạn hiệu lực & Mật khẩu bảo vệ
                {(expiresAt || linkPassword) && (
                  <span style={{ fontSize: '0.72rem', background: '#e8f0fe', color: '#1a73e8', padding: '0.1rem 0.45rem', borderRadius: '999px' }}>
                    Đang bật
                  </span>
                )}
              </span>
              {showAdvanced ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showAdvanced && (
              <div className="qr-advanced-box animate-fade-in">
                <div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                    <Calendar size={14} /> Ngày hết hiệu lực
                  </label>
                  <input
                    type="date"
                    value={expiresAt}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className="qr-sub-input"
                  />
                </div>
                <div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                    <Lock size={14} /> Mật khẩu bảo vệ link
                  </label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                      type={showPwd ? 'text' : 'password'}
                      value={linkPassword}
                      onChange={(e) => setLinkPassword(e.target.value)}
                      placeholder="Để trống nếu công khai..."
                      className="qr-sub-input"
                      style={{ paddingRight: '2.2rem' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd(!showPwd)}
                      style={{ position: 'absolute', right: '0.55rem', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex' }}
                      title={showPwd ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="qr-error-banner">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || !originalUrl.trim()}
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.9rem', fontSize: '1rem', fontWeight: 700, borderRadius: '14px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin" size={19} /> Đang tạo liên kết...
                </>
              ) : (
                <>
                  Rút Gọn & Tạo Mã QR <ArrowRight size={19} />
                </>
              )}
            </button>
          </form>

          {shortenedUrl && (
            <div className="qr-result-card animate-fade-in">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1e40af', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  ✓ Liên kết đã sẵn sàng
                </span>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 600, padding: '0.15rem 0.5rem', borderRadius: '999px', background: '#ffffff', color: '#1e3a8a', border: '1px solid #bfdbfe' }}>
                    {createdMeta?.expiresAt ? `Hết hạn: ${new Date(createdMeta.expiresAt).toLocaleDateString('vi-VN')}` : 'Hiệu lực vĩnh viễn'}
                  </span>
                  {createdMeta?.hasPassword && (
                    <span style={{ fontSize: '0.72rem', fontWeight: 600, padding: '0.15rem 0.5rem', borderRadius: '999px', background: '#fef3c7', color: '#b45309', border: '1px solid #fde68a' }}>
                      🔐 Có mật khẩu
                    </span>
                  )}
                </div>
              </div>

              <div className="qr-result-link-row">
                <input readOnly value={shortenedUrl} onClick={(e) => (e.target as HTMLInputElement).select()} />
                <a
                  href={shortenedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#64748b', display: 'inline-flex', padding: '0.35rem' }}
                  title="Mở thử liên kết"
                >
                  <ExternalLink size={16} />
                </a>
                <button
                  type="button"
                  onClick={handleCopy}
                  className={`qr-copy-btn ${isCopied ? 'copied' : ''}`}
                >
                  {isCopied ? <><Check size={15} /> Đã chép</> : <><Copy size={15} /> Sao chép</>}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Cột phải: Mã QR Code & Tùy chỉnh */}
        <div className="qr-panel">
          <div className="qr-preview-box">
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <QrCode size={18} color="#1a73e8" /> Xem Trước Mã QR Code
            </h3>

            {shortenedUrl ? (
              <div className="qr-code-frame">
                <img src={qrPreviewSrc} alt="QR Code" />
              </div>
            ) : (
              <div className="qr-placeholder-frame">
                <QrCode size={42} strokeWidth={1.5} />
                <span style={{ fontSize: '0.82rem', lineHeight: 1.4 }}>
                  Mã QR độ phân giải cao sẽ xuất hiện ngay sau khi bạn bấm <strong>Rút Gọn</strong>
                </span>
              </div>
            )}

            <div className="qr-customization-box">
              <div className="qr-custom-row">
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  <Palette size={15} /> Màu mã QR
                </label>
                <div className="qr-color-swatches">
                  {['#000000', '#1a73e8', '#7c3aed', '#dc2626'].map(c => (
                    <button
                      key={c}
                      type="button"
                      className={`qr-swatch ${qrColor.toLowerCase() === c ? 'active' : ''}`}
                      style={{ background: c }}
                      onClick={() => setQrColor(c)}
                      title={`Chọn màu ${c}`}
                    />
                  ))}
                  <input
                    type="color"
                    value={qrColor}
                    onChange={(e) => setQrColor(e.target.value)}
                    style={{ width: '26px', height: '26px', border: 'none', padding: 0, background: 'transparent', cursor: 'pointer' }}
                    title="Tùy chọn màu khác"
                  />
                </div>
              </div>

              <div className="qr-custom-row">
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  <Maximize size={15} /> Viền trắng ({qrMargin})
                </label>
                <input
                  type="range"
                  min="0"
                  max="5"
                  value={qrMargin}
                  onChange={(e) => setQrMargin(Number(e.target.value))}
                  style={{ width: '110px', accentColor: '#1a73e8' }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadQr}
              disabled={!shortenedUrl || isDownloading}
              className="btn btn-primary"
              style={{
                width: '100%',
                padding: '0.8rem',
                borderRadius: '12px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
                opacity: shortenedUrl ? 1 : 0.55
              }}
            >
              {isDownloading ? (
                <>
                  <Loader2 className="animate-spin" size={18} /> Đang tải ảnh QR...
                </>
              ) : (
                <>
                  <Download size={18} /> Tải Ảnh QR (PNG 500px)
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
