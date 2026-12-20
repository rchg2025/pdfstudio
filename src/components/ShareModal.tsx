import React, { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  Mail,
  MessageCircle,
  QrCode,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { ALL_TOOLS, BASE_SITE_URL } from '../data/toolsConfig';
import './ShareModal.css';

export interface SharePayload {
  title?: string;
  description?: string;
  url?: string;
}

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  payload?: SharePayload | null;
}

const DEFAULT_SHARE_TITLE = 'RCHG Studio - Bộ Công Cụ PDF, Ảnh AI & Tiện Ích Giảng Dạy';
const DEFAULT_SHARE_DESC =
  'Nền tảng trực tuyến tất cả trong một: Xử lý PDF, đồ họa hình ảnh AI, phòng thi trắc nghiệm, điểm danh QR động và công tác Đảng.';

export const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose, payload }) => {
  const location = useLocation();
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [showQr, setShowQr] = useState(false);

  const resolved = useMemo(() => {
    const matchedTool = ALL_TOOLS.find((t) => t.path === location.pathname);
    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : BASE_SITE_URL;

    const url = payload?.url || `${origin}${location.pathname}${location.search || ''}`;
    const title =
      payload?.title ||
      (matchedTool ? matchedTool.title.replace(/^[^\w\p{L}]+/u, '').trim() : DEFAULT_SHARE_TITLE);
    const description =
      payload?.description || (matchedTool ? matchedTool.desc : DEFAULT_SHARE_DESC);

    return { url, title, description };
  }, [payload, location.pathname, location.search]);

  useEffect(() => {
    if (!isOpen) {
      setCopied(false);
      setShowQr(false);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !showQr) return;
    let active = true;
    QRCode.toDataURL(resolved.url, {
      width: 240,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [isOpen, showQr, resolved.url]);

  if (!isOpen) return null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(resolved.url);
      setCopied(true);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = resolved.url;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
    }
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: resolved.title,
          text: resolved.description,
          url: resolved.url,
        });
      } catch {
        // User cancelled native share sheet
      }
    } else {
      handleCopyLink();
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `qr-share-rchg-studio.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const encodedUrl = encodeURIComponent(resolved.url);
  const encodedTitle = encodeURIComponent(resolved.title);
  const encodedEmailBody = encodeURIComponent(
    `${resolved.title}\n${resolved.description}\n\nTruy cập ngay tại: ${resolved.url}`
  );
  const encodedWhatsappText = encodeURIComponent(`${resolved.title}\n${resolved.url}`);
  const zaloJsonBytes = new TextEncoder().encode(JSON.stringify({ url: resolved.url }));
  const zaloBase64 = window.btoa(String.fromCharCode(...zaloJsonBytes));
  const zaloShareUrl = `https://sp.zalo.me/share_inline?d=${encodeURIComponent(zaloBase64)}`;

  const platforms = [
    {
      name: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      bg: '#1877f2',
      badge: 'f',
    },
    {
      name: 'Zalo',
      href: zaloShareUrl,
      bg: '#0068ff',
      badge: 'Z',
    },
    {
      name: 'Telegram',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
      bg: '#0088cc',
      icon: <Send size={17} />,
    },
    {
      name: 'WhatsApp',
      href: `https://wa.me/?text=${encodedWhatsappText}`,
      bg: '#25d366',
      icon: <MessageCircle size={17} />,
    },
    {
      name: 'X / Twitter',
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
      bg: '#0f172a',
      badge: '𝕏',
    },
    {
      name: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      bg: '#0a66c2',
      badge: 'in',
    },
    {
      name: 'Email',
      href: `mailto:?subject=${encodedTitle}&body=${encodedEmailBody}`,
      bg: '#ea4335',
      icon: <Mail size={17} />,
      isMail: true,
    },
  ];

  const supportsNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div
      className="share-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="share-modal-card">
        <div className="share-modal-header">
          <div className="share-modal-title-wrap">
            <div className="share-modal-icon-badge">
              <Share2 size={18} />
            </div>
            <div>
              <h3 id="share-modal-title" className="share-modal-heading">
                Chia sẻ ứng dụng & tiện ích
              </h3>
              <p className="share-modal-subheading">
                Gửi liên kết qua mạng xã hội, email hoặc mã QR
              </p>
            </div>
          </div>
          <button
            type="button"
            className="share-modal-close"
            onClick={onClose}
            aria-label="Đóng hộp thoại chia sẻ"
          >
            <X size={18} />
          </button>
        </div>

        <div className="share-modal-body">
          <div className="share-preview-box">
            <div className="share-preview-title">{resolved.title}</div>
            <div className="share-preview-desc">{resolved.description}</div>
          </div>

          <div>
            <div className="share-section-label">Liên kết trực tiếp</div>
            <div className="share-link-row">
              <input
                type="text"
                className="share-link-input"
                value={resolved.url}
                readOnly
                onFocus={(e) => e.currentTarget.select()}
                aria-label="Đường dẫn chia sẻ"
              />
              <button
                type="button"
                className={`share-copy-btn ${copied ? 'copied' : ''}`}
                onClick={handleCopyLink}
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}
                <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
              </button>
            </div>
          </div>

          <div>
            <div className="share-section-label">Chia sẻ nhanh qua</div>
            <div className="share-platforms-grid">
              {platforms.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  target={item.isMail ? undefined : '_blank'}
                  rel={item.isMail ? undefined : 'noopener noreferrer'}
                  className="share-platform-btn"
                >
                  <span className="share-platform-icon" style={{ background: item.bg }}>
                    {item.icon || item.badge}
                  </span>
                  <span>{item.name}</span>
                </a>
              ))}

              <button
                type="button"
                className="share-platform-btn"
                onClick={() => setShowQr((prev) => !prev)}
              >
                <span
                  className="share-platform-icon"
                  style={{ background: showQr ? '#4f46e5' : '#475569' }}
                >
                  <QrCode size={17} />
                </span>
                <span>{showQr ? 'Ẩn mã QR' : 'Mã QR'}</span>
              </button>

              {supportsNativeShare && (
                <button
                  type="button"
                  className="share-platform-btn"
                  onClick={handleNativeShare}
                >
                  <span className="share-platform-icon" style={{ background: '#0284c7' }}>
                    <Share2 size={17} />
                  </span>
                  <span>Khác...</span>
                </button>
              )}
            </div>
          </div>

          {showQr && (
            <div className="share-qr-panel">
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt="Mã QR chia sẻ ứng dụng"
                  className="share-qr-img"
                />
              )}
              <div className="share-qr-info">
                <div className="share-qr-title">Quét mã QR để mở nhanh</div>
                <div className="share-qr-desc">
                  Học viên hoặc đồng nghiệp có thể dùng camera điện thoại hoặc Zalo để quét trực tiếp.
                </div>
                <button
                  type="button"
                  className="share-qr-download-btn"
                  onClick={handleDownloadQr}
                  disabled={!qrDataUrl}
                >
                  <Download size={14} />
                  <span>Tải ảnh QR (.png)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShareModal;
