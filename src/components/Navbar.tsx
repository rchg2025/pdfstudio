import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Layers, Menu, X, ChevronDown, Crown, User, Search,
  Building2, GraduationCap, FileText, Image as ImageIcon, Sparkles,
  QrCode, Trophy, FileCheck2, Bot, Presentation, Film, Mic, BookOpen,
  PenTool, FileEdit, FileStack, FileMinus, SplitSquareHorizontal,
  FileArchive, Images, Stamp, ShieldCheck, Wand2, Crop, Maximize,
  Eraser, RefreshCw, Video, Scissors, Music, Volume2, Link as LinkIcon,
  HardDrive, Type, Compass, Grid, Award, Clock, MessageSquare, Calculator, FileSearch, Gamepad2, Share2,
  LayoutDashboard, LogOut, FolderUp
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import SubscriptionModal from './SubscriptionModal';
import GlobalSearchModal from './GlobalSearchModal';
import ShareModal from './ShareModal';
import './Navbar.css';

interface MegaMenuItem {
  to: string;
  label: string;
  desc?: string;
  badge?: string;
  badgeColor?: string;
  icon: React.ReactNode;
}

interface MegaMenuColumn {
  title: string;
  items: MegaMenuItem[];
}

interface MegaMenuGroup {
  id: string;
  label: string;
  badge?: string;
  badgeVariant?: 'party' | 'hot';
  accentColor: string;
  icon: React.ReactNode;
  footerLink?: { to: string; label: string };
  columns: MegaMenuColumn[];
}

const MEGA_MENU_GROUPS: MegaMenuGroup[] = [
  {
    id: 'party',
    label: 'Công tác Đảng',
    badge: 'MỚI',
    badgeVariant: 'party',
    accentColor: '#b91c1c',
    icon: <Building2 size={15} />,
    footerLink: { to: '/cong-tac-dang', label: 'Mở Trung Tâm Công Tác Đảng (200+ biểu mẫu)' },
    columns: [
      {
        title: 'Biểu mẫu kiểm điểm & đánh giá',
        items: [
          { to: '/cong-tac-dang', label: 'Trung Tâm Công Tác Đảng', desc: '200+ Biểu mẫu chuẩn TW, tra cứu AI', badge: 'MỚI', badgeColor: '#b91c1c', icon: <Building2 size={16} /> },
          { to: '/cham-diem-dang-vien', label: 'Biểu Điểm Đánh Giá 397-HD/ĐU', desc: 'Chấm điểm Phụ lục 2, 3, 4, 5 tự động', icon: <Award size={16} /> },
          { to: '/kiem-diem-tap-the-mau-01', label: 'Kiểm Điểm Tập Thể (Mẫu 01)', desc: 'Chi bộ, Cấp ủy, Ban Giám hiệu', icon: <Layers size={16} /> },
          { to: '/ban-kiem-diem-dang-vien-mau-02a', label: 'Kiểm Điểm Mẫu 02A (Lãnh Đạo)', desc: 'Cán bộ giữ chức vụ lãnh đạo', icon: <FileText size={16} /> }
        ]
      },
      {
        title: 'Hồ sơ cá nhân & cam kết',
        items: [
          { to: '/ban-kiem-diem-dang-vien-mau-02b', label: 'Kiểm Điểm Mẫu 02B (Cá Nhân)', desc: 'Đảng viên, giảng viên, nhân viên', icon: <FileText size={16} /> },
          { to: '/ban-kiem-diem-dang-vien-mau-02c', label: 'Kiểm Điểm Mẫu 02C (HSSV)', desc: 'Đảng viên là học sinh sinh viên', icon: <GraduationCap size={16} /> },
          { to: '/ban-cam-ket-tu-duong-ren-luyen-dang-vien', label: 'Cam Kết Tu Dưỡng', desc: 'Cam kết đầu năm, AI soạn 5 mục', icon: <PenTool size={16} /> },
          { to: '/bo-sung-ho-so-dang-vien', label: 'Bổ Sung Hồ Sơ ĐV (Mẫu 3)', desc: 'Chuẩn hóa chữ K, xuất Word/PDF', icon: <FileCheck2 size={16} /> }
        ]
      }
    ]
  },
  {
    id: 'edtech',
    label: 'Giảng dạy & AI',
    badge: 'HOT',
    badgeVariant: 'hot',
    accentColor: '#4f46e5',
    icon: <GraduationCap size={15} />,
    columns: [
      {
        title: 'Lớp học & Tương tác trực tiếp',
        items: [
          { to: '/dau-truong-live', label: 'Đấu Trường Live', desc: 'Kahoot đố vui trực tiếp, máy chiếu', badge: 'HOT', badgeColor: '#ef4444', icon: <Sparkles size={16} /> },
          { to: '/quan-ly-diem-danh', label: 'Điểm Danh QR Động', desc: 'Chống gian lận, GPS & đổi mã 8s', badge: 'MỚI', badgeColor: '#10b981', icon: <QrCode size={16} /> },
          { to: '/nop-bai-thuc-hanh', label: 'Nộp Bài Thực Hành', desc: 'Thu bài cá nhân/nhóm lưu Drive & nén ZIP', badge: 'MỚI', badgeColor: '#2563eb', icon: <FolderUp size={16} /> },
          { to: '/bang-vinh-danh', label: 'Bảng Vinh Danh', desc: 'Tích điểm, Top 1-2-3, Huy hiệu', icon: <Trophy size={16} /> },
          { to: '/quan-ly-thi-trac-nghiem', label: 'Thi Trắc Nghiệm', desc: 'Tự luận, thực hành, xuất LMS', icon: <FileCheck2 size={16} /> },
          { to: '/buc-tuong-cau-hoi', label: 'Bức Tường Câu Hỏi (Q&A)', desc: 'Hỏi đáp ẩn danh & bình chọn trực tiếp', icon: <MessageSquare size={16} /> },
          { to: '/vong-quay-lop-hoc', label: 'Vòng Quay Lớp Học', desc: 'Gọi tên ngẫu nhiên sinh động', icon: <RefreshCw size={16} /> },
          { to: '/dong-ho-hoat-dong', label: 'Đồng Hồ Hoạt Động', desc: 'Đếm ngược thảo luận nhóm & âm báo', icon: <Clock size={16} /> }
        ]
      },
      {
        title: 'Học liệu & Trò chơi tương tác',
        items: [
          { to: '/tro-choi-giang-day', label: 'Trò Chơi Giảng Dạy', desc: 'Hộp quà bí mật, thẻ lật, đảo chữ AI', badge: 'MỚI', badgeColor: '#f59e0b', icon: <Gamepad2 size={16} /> },
          { to: '/anh-tuong-tac-hotspot', label: 'Ảnh Tương Tác Hotspot', desc: 'Gắn điểm chạm tương tác lên ảnh', icon: <Compass size={16} /> },
          { to: '/phieu-bai-tap-tuong-tac', label: 'Phiếu Bài Tập Tương Tác', desc: 'Kéo thả, điền khuyết trực tuyến', icon: <Grid size={16} /> },
          { to: '/tinh-huong-phan-nhanh', label: 'Tình Huống Phân Nhánh', desc: 'Kịch bản mô phỏng ra quyết định', icon: <Layers size={16} /> },
          { to: '/doi-chieu-truoc-sau', label: 'Đối Chiếu Trước - Sau', desc: 'Thanh trượt so sánh trực quan 2 ảnh', icon: <SplitSquareHorizontal size={16} /> },
          { to: '/quy-trinh-sop', label: 'Sắp Xếp Quy Trình SOP', desc: 'Bài tập kéo thả thứ tự các bước', icon: <Layers size={16} /> },
          { to: '/phan-loai-ghep-noi', label: 'Phân Loại & Ghép Nối', desc: 'Ghép khái niệm, phân nhóm kiến thức', icon: <Grid size={16} /> },
          { to: '/bang-tinh-chuyen-nganh', label: 'Bảng Tính Chuyên Ngành', desc: 'Tạo công thức tính nhanh tương tác', icon: <Calculator size={16} /> }
        ]
      },
      {
        title: 'Trợ lý AI & LMS',
        items: [
          { to: '/hoi-dap-pdf-ai', label: 'Hỏi Đáp PDF AI', desc: 'Đọc hiểu giáo trình, trích dẫn nguồn', badge: 'MỚI', badgeColor: '#2563eb', icon: <Bot size={16} /> },
          { to: '/soan-de-thi-ai', label: 'Soạn Đề Thi AI', desc: 'Bóc tách giáo trình ra ma trận đề', icon: <Sparkles size={16} /> },
          { to: '/soan-bai-giang-ai', label: 'Soạn Slide PPTX AI', desc: 'Tạo slide & giáo án chuẩn 5512', icon: <Presentation size={16} /> },
          { to: '/kich-ban-video-ai', label: 'Kịch Bản Video AI', desc: 'Phân cảnh 6-10s liền mạch', icon: <Film size={16} /> },
          { to: '/ai-podcast-studio', label: 'AI Podcast Studio', desc: 'Đối thoại 2 giọng đọc & nhạc nền', badge: 'MỚI', badgeColor: '#9333ea', icon: <Mic size={16} /> },
          { to: '/the-ghi-nho-flashcard', label: 'Flashcards AI', desc: 'Thẻ ghi nhớ & ôn tập nhanh', icon: <BookOpen size={16} /> },
          { to: '/xuat-ma-nhung', label: 'Xuất Mã Nhúng LMS', desc: 'Nhúng nội dung vào Canvas/Moodle', icon: <Layers size={16} /> }
        ]
      }
    ]
  },
  {
    id: 'pdf',
    label: 'Công cụ PDF',
    accentColor: '#0284c7',
    icon: <FileText size={15} />,
    columns: [
      {
        title: 'Biên tập & Ký số',
        items: [
          { to: '/pdf-editor', label: 'Chỉnh sửa PDF', desc: 'Sửa chữ, xóa trắng, chèn con dấu', icon: <FileEdit size={16} /> },
          { to: '/ky-ten-pdf', label: 'Ký Tên PDF', desc: 'Ký tay, chèn chữ ký & ngày tháng', badge: 'MỚI', badgeColor: '#4f46e5', icon: <PenTool size={16} /> },
          { to: '/dong-dau-pdf', label: 'Đóng Dấu PDF', desc: 'Watermark chữ hoặc logo bản quyền', icon: <Stamp size={16} /> },
          { to: '/danh-so-trang-pdf', label: 'Đánh Số Trang PDF', desc: 'Đánh số trang chuẩn in ấn', icon: <FileText size={16} /> },
          { to: '/bao-mat-pdf', label: 'Bảo mật PDF', desc: 'Đặt mật khẩu hoặc mở khóa PDF', icon: <ShieldCheck size={16} /> }
        ]
      },
      {
        title: 'Nối, tách & chuyển đổi',
        items: [
          { to: '/pdf-merge-split', label: 'Nối & Tách PDF', desc: 'Gộp nhiều PDF hoặc trích xuất trang', icon: <FileStack size={16} /> },
          { to: '/xoa-trang-pdf', label: 'Xóa Trang PDF', desc: 'Loại bỏ trang thừa nhanh chóng', icon: <FileMinus size={16} /> },
          { to: '/pdf-compare', label: 'So sánh PDF', desc: 'Đối chiếu khác biệt giữa 2 bản PDF', icon: <SplitSquareHorizontal size={16} /> },
          { to: '/pdf-compressor', label: 'Nén PDF', desc: 'Giảm dung lượng giữ nguyên độ nét', icon: <FileArchive size={16} /> },
          { to: '/pdf-to-image', label: 'PDF sang Ảnh', desc: 'Xuất từng trang PDF thành PNG/JPG', icon: <Images size={16} /> },
          { to: '/jpg-sang-pdf', label: 'JPG sang PDF', desc: 'Chuyển nhiều ảnh thành file PDF', icon: <ImageIcon size={16} /> }
        ]
      }
    ]
  },
  {
    id: 'media',
    label: 'Ảnh & Media',
    accentColor: '#9333ea',
    icon: <ImageIcon size={15} />,
    columns: [
      {
        title: 'Sáng tạo & Chỉnh sửa ảnh',
        items: [
          { to: '/tao-anh-ai', label: 'Tạo Ảnh AI', desc: 'Sinh ảnh minh họa từ mô tả', icon: <Wand2 size={16} /> },
          { to: '/tao-anh-the', label: 'Ảnh Thẻ AI', desc: 'Tách nền xanh/trắng chuẩn 3x4, 4x6', icon: <User size={16} /> },
          { to: '/photo-enhancer', label: 'Nâng Cấp Ảnh Studio', desc: 'Làm đẹp chân dung, phục hồi ảnh', icon: <Sparkles size={16} /> },
          { to: '/bo-loc-anh', label: 'Bộ Lọc Màu', desc: 'Chỉnh sáng, tương phản & preset màu', icon: <Sparkles size={16} /> },
          { to: '/ghep-anh-nghe-thuat', label: 'Ghép Ảnh Collage', desc: 'Ghép khung lưới ảnh nghệ thuật', icon: <Grid size={16} /> },
          { to: '/tao-khung', label: 'Khung Hình Sự Kiện', desc: 'Ghép avatar theo khung PNG trong suốt', icon: <Layers size={16} /> },
          { to: '/watermark-studio', label: 'Đóng Dấu Ảnh Hàng Loạt', desc: 'Chèn logo/chữ bản quyền nhiều ảnh', icon: <Stamp size={16} /> }
        ]
      },
      {
        title: 'Tối ưu & Cắt ghép ảnh',
        items: [
          { to: '/xoa-nen-mau', label: 'Xóa Nền Màu', desc: 'Tách nền trong suốt trực tiếp', icon: <Eraser size={16} /> },
          { to: '/tang-do-net-anh', label: 'Tăng Độ Nét Ảnh', desc: 'Làm nét ảnh mờ & phục hồi chi tiết', icon: <Wand2 size={16} /> },
          { to: '/image-converter', label: 'Đổi Đuôi Ảnh', desc: 'PNG, JPG, WebP, HEIC sang chuẩn mới', icon: <RefreshCw size={16} /> },
          { to: '/image-compressor', label: 'Nén Ảnh', desc: 'Giảm dung lượng ảnh hàng loạt', icon: <FileArchive size={16} /> },
          { to: '/crop-anh', label: 'Crop Ảnh', desc: 'Cắt ảnh theo tỷ lệ tự do hoặc chuẩn', icon: <Crop size={16} /> },
          { to: '/resize-anh', label: 'Resize Ảnh', desc: 'Đổi kích thước pixel hàng loạt', icon: <Maximize size={16} /> }
        ]
      },
      {
        title: 'Âm thanh & Video',
        items: [
          { to: '/tai-video-am-thanh', label: 'Tải Video / MP3', desc: 'Tải nhanh video & tách nhạc', icon: <Video size={16} /> },
          { to: '/quay-man-hinh', label: 'Quay Màn Hình', desc: 'Ghi hình bài giảng kèm micro/webcam', icon: <Video size={16} /> },
          { to: '/cat-video', label: 'Cắt Video', desc: 'Cắt đoạn video trực tiếp trên trình duyệt', icon: <Scissors size={16} /> },
          { to: '/noi-video', label: 'Nối Video', desc: 'Ghép nhiều video thành 1 clip liền mạch', icon: <Film size={16} /> },
          { to: '/tao-phu-de-video', label: 'Tạo Phụ Đề Video AI', desc: 'Nhận diện giọng nói & chèn sub tự động', badge: 'MỚI', badgeColor: '#9333ea', icon: <Type size={16} /> },
          { to: '/tach-am-thanh-video', label: 'Tách Âm Thanh Video', desc: 'Trích xuất MP3/WAV từ file video', icon: <Music size={16} /> },
          { to: '/cat-ghep-am-thanh', label: 'Cắt Ghép Audio', desc: 'Biên tập MP3/WAV nhanh gọn', icon: <Music size={16} /> },
          { to: '/doc-van-ban', label: 'Đọc Văn Bản (TTS)', desc: 'Chuyển văn bản thành giọng nói tự nhiên', icon: <Volume2 size={16} /> }
        ]
      }
    ]
  },
  {
    id: 'utils',
    label: 'Tiện ích',
    accentColor: '#059669',
    icon: <Sparkles size={15} />,
    columns: [
      {
        title: 'Văn phòng & Chia sẻ',
        items: [
          { to: '/qr-link', label: 'QR & Rút gọn Link', desc: 'Tạo link ngắn, mật khẩu, hạn dùng & QR', icon: <LinkIcon size={16} /> },
          { to: '/tao-ma-qr-nang-cao', label: 'Tạo Mã QR Nâng Cao', desc: 'QR logo, màu thương hiệu, xuất SVG/PNG', icon: <QrCode size={16} /> },
          { to: '/xoa-dau-tieng-viet', label: 'Xóa Dấu Tiếng Việt', desc: 'Chuẩn hóa tên file & văn bản không dấu', icon: <Type size={16} /> },
          { to: '/sao-chep-drive', label: 'Sao Chép Google Drive', desc: 'Nhân bản thư mục/tài liệu Drive nhanh', icon: <HardDrive size={16} /> }
        ]
      },
      {
        title: 'Hệ thống & Kiểm duyệt',
        items: [
          { to: '/kiem-tra-dao-van-chinh-ta', label: 'Kiểm Tra Đạo Văn & Chính Tả', desc: 'Soát lỗi chính tả, ngữ pháp & văn bản AI', badge: 'MỚI', badgeColor: '#059669', icon: <FileSearch size={16} /> },
          { to: '/kiem-tra-ban-quyen-video', label: 'Kiểm Tra Bản Quyền Video', desc: 'Rà soát bản quyền âm thanh, hình ảnh', icon: <ShieldCheck size={16} /> },
          { to: '/tim-file-trung', label: 'Tìm File Trùng Lặp', desc: 'Quét và dọn dẹp tệp trùng trong thư mục', icon: <FileStack size={16} /> },
          { to: '/toi-uu-may-tinh', label: 'Tối Ưu Máy Tính', desc: 'Hướng dẫn & công cụ dọn dẹp hệ thống', icon: <Sparkles size={16} /> }
        ]
      }
    ]
  }
];

const Navbar = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeDesktopMenu, setActiveDesktopMenu] = useState<string | null>(null);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  
  const location = useLocation();
  const { user, logout, isExpired, remainingDays } = useAuth();
  const megaMenuWrapperRef = useRef<HTMLDivElement>(null);
  const closeMenuTimerRef = useRef<number | null>(null);
  const mobileNavRef = useRef<HTMLElement>(null);

  // Keyboard shortcut Ctrl+K / Cmd+K to open search, Escape to close mega menu
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(prev => !prev);
      } else if (e.key === 'Escape') {
        setActiveDesktopMenu(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close menus when route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setActiveDesktopMenu(null);
  }, [location]);

  // Close mobile menu and desktop mega menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (
        isMobileMenuOpen &&
        mobileNavRef.current &&
        !mobileNavRef.current.contains(target) &&
        !(target as Element).closest('.mobile-menu-btn')
      ) {
        setIsMobileMenuOpen(false);
      }
      if (
        activeDesktopMenu &&
        megaMenuWrapperRef.current &&
        !megaMenuWrapperRef.current.contains(target)
      ) {
        setActiveDesktopMenu(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isMobileMenuOpen, activeDesktopMenu]);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(prev => !prev);
  };

  const openDesktopMenu = (id: string) => {
    if (closeMenuTimerRef.current) {
      window.clearTimeout(closeMenuTimerRef.current);
      closeMenuTimerRef.current = null;
    }
    setActiveDesktopMenu(id);
  };

  const scheduleCloseDesktopMenu = () => {
    if (closeMenuTimerRef.current) {
      window.clearTimeout(closeMenuTimerRef.current);
    }
    closeMenuTimerRef.current = window.setTimeout(() => {
      setActiveDesktopMenu(null);
    }, 150);
  };

  const currentGroup = MEGA_MENU_GROUPS.find(g => g.id === activeDesktopMenu) || null;
  const isGroupRouteActive = (group: MegaMenuGroup) =>
    group.columns.some(col => col.items.some(item => location.pathname === item.to));

  return (
    <header className="navbar">
      <div className="navbar-content">
        <Link to="/" className="navbar-brand">
          <div className="navbar-logo">
            <Layers size={18} />
          </div>
          RCHG Studio
        </Link>

        {/* Desktop Grouped Mega Menu */}
        <div
          className="desktop-mega-nav-wrap"
          ref={megaMenuWrapperRef}
          onMouseLeave={scheduleCloseDesktopMenu}
        >
          <nav className="desktop-mega-triggers" aria-label="Menu chính">
            {MEGA_MENU_GROUPS.map((group) => {
              const isOpen = activeDesktopMenu === group.id;
              const isRouteActive = isGroupRouteActive(group);
              return (
                <button
                  key={group.id}
                  type="button"
                  className={`mega-trigger-btn ${isOpen ? 'open' : ''} ${isRouteActive ? 'route-active' : ''}`}
                  onMouseEnter={() => openDesktopMenu(group.id)}
                  onClick={() => setActiveDesktopMenu(isOpen ? null : group.id)}
                  aria-expanded={isOpen}
                  style={{ '--group-accent': group.accentColor } as React.CSSProperties}
                >
                  <span className="mega-trigger-icon">{group.icon}</span>
                  <span>{group.label}</span>
                  {group.badge && (
                    <span className={`mega-trigger-badge ${group.badgeVariant || ''}`}>
                      {group.badge}
                    </span>
                  )}
                  <ChevronDown size={14} className={`mega-chevron ${isOpen ? 'rotated' : ''}`} />
                </button>
              );
            })}
          </nav>

          {currentGroup && (
            <div
              className={`desktop-mega-panel cols-${currentGroup.columns.length}`}
              onMouseEnter={() => openDesktopMenu(currentGroup.id)}
              style={{ '--group-accent': currentGroup.accentColor } as React.CSSProperties}
            >
              <div className="mega-panel-columns">
                {currentGroup.columns.map((col, idx) => (
                  <div key={idx} className="mega-panel-col">
                    <div className="mega-col-title">{col.title}</div>
                    <div className="mega-col-items">
                      {col.items.map((item) => (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          onClick={() => setActiveDesktopMenu(null)}
                          className={({ isActive }) =>
                            `mega-menu-item ${isActive ? 'active' : ''}`
                          }
                        >
                          <span className="mega-item-icon">{item.icon}</span>
                          <div className="mega-item-body">
                            <div className="mega-item-title">
                              <span>{item.label}</span>
                              {item.badge && (
                                <span
                                  className="mega-item-badge"
                                  style={{ background: item.badgeColor || '#10b981' }}
                                >
                                  {item.badge}
                                </span>
                              )}
                            </div>
                            {item.desc && <div className="mega-item-desc">{item.desc}</div>}
                          </div>
                        </NavLink>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {currentGroup.footerLink && (
                <div className="mega-panel-footer">
                  <Link
                    to={currentGroup.footerLink.to}
                    onClick={() => setActiveDesktopMenu(null)}
                    className="mega-footer-cta"
                  >
                    <span>{currentGroup.footerLink.label}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile Navigation Drawer / Menu */}
        <nav 
          ref={mobileNavRef}
          className={`navbar-links-mobile ${isMobileMenuOpen ? 'mobile-open' : ''}`}
        >
          {/* Mobile Search Button */}
          <div className="mobile-search-btn-wrap" style={{ padding: '0 0 0.75rem', width: '100%' }}>
            <button
              type="button"
              className="navbar-search-trigger mobile-search-trigger"
              onClick={() => { setIsMobileMenuOpen(false); setIsSearchOpen(true); }}
            >
              <Search size={16} />
              <span>Tìm kiếm công cụ...</span>
              <kbd>Tìm</kbd>
            </button>
          </div>

          <div className="mobile-user-status-card">
            {user ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', width: '100%', marginBottom: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Tài khoản:</span>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>{user.name || user.email}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Gói cước:</span>
                  <button 
                    type="button" 
                    onClick={() => { setIsMobileMenuOpen(false); setIsSubscriptionModalOpen(true); }}
                    style={{ 
                      display: 'inline-flex', 
                      alignItems: 'center', 
                      gap: '0.35rem', 
                      padding: '0.3rem 0.65rem',
                      borderRadius: '9999px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      border: isExpired ? '1px solid #f87171' : user.isLifetime ? '1px solid #34d399' : '1px solid #93c5fd',
                      background: isExpired ? '#fef2f2' : user.isLifetime ? '#ecfdf5' : '#eff6ff',
                      color: isExpired ? '#dc2626' : user.isLifetime ? '#059669' : '#1d4ed8',
                      cursor: 'pointer'
                    }}
                  >
                    <Crown size={14} />
                    {user.isLifetime ? 'Gói Vĩnh Viễn' : isExpired ? 'Hết hạn (Gia hạn)' : `Còn ${remainingDays} ngày`}
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', width: '100%', marginBottom: '0.5rem' }}>
                <NavLink 
                  to="/login" 
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="btn btn-primary" 
                  style={{ width: '100%', padding: '0.6rem 1rem', fontSize: '0.9rem', fontWeight: 600 }}
                >
                  Đăng nhập tài khoản
                </NavLink>
              </div>
            )}
          </div>

          {/* Nhóm nổi bật: Công tác Đảng & Giảng dạy */}
          <div className="mobile-section-heading">
            <span>⭐ Nhóm Chức Năng Công Tác Đảng</span>
            <span className="mobile-section-tag" style={{ background: '#fef2f2', color: '#b91c1c' }}>Mới</span>
          </div>
          <div className="mobile-featured-grid">
            <NavLink to="/cong-tac-dang" className={({isActive}) => isActive ? "mobile-featured-card active" : "mobile-featured-card"}>
              <div className="mfc-icon" style={{ background: 'rgba(185, 28, 28, 0.15)', color: '#b91c1c' }}>⭐</div>
              <div className="mfc-info">
                <div className="mfc-title">Trung Tâm Công Tác Đảng</div>
                <div className="mfc-desc">200+ Biểu mẫu chuẩn TW, tra cứu & xuất Word</div>
              </div>
            </NavLink>

            <NavLink to="/cham-diem-dang-vien" className={({isActive}) => isActive ? "mobile-featured-card active" : "mobile-featured-card"}>
              <div className="mfc-icon" style={{ background: 'rgba(185, 28, 28, 0.15)', color: '#b91c1c' }}>📊</div>
              <div className="mfc-info">
                <div className="mfc-title">Biểu Điểm Đánh Giá 397-HD/ĐU</div>
                <div className="mfc-desc">Chấm điểm Phụ lục 2, 3, 4, 5 tự động</div>
              </div>
            </NavLink>

            <NavLink to="/kiem-diem-tap-the-mau-01" className={({isActive}) => isActive ? "mobile-featured-card active" : "mobile-featured-card"}>
              <div className="mfc-icon" style={{ background: 'rgba(185, 28, 28, 0.15)', color: '#b91c1c' }}>🏛️</div>
              <div className="mfc-info">
                <div className="mfc-title">Kiểm Điểm Tập Thể (Mẫu 01)</div>
                <div className="mfc-desc">Dành cho Chi bộ, Cấp ủy, Ban Giám hiệu</div>
              </div>
            </NavLink>

            <NavLink to="/ban-kiem-diem-dang-vien-mau-02a" className={({isActive}) => isActive ? "mobile-featured-card active" : "mobile-featured-card"}>
              <div className="mfc-icon" style={{ background: 'rgba(185, 28, 28, 0.15)', color: '#b91c1c' }}>🎖️</div>
              <div className="mfc-info">
                <div className="mfc-title">Kiểm Điểm Mẫu 02A (Lãnh Đạo)</div>
                <div className="mfc-desc">Kiểm điểm Đảng viên 2026, AI hỗ trợ</div>
              </div>
            </NavLink>

            <NavLink to="/ban-kiem-diem-dang-vien-mau-02b" className={({isActive}) => isActive ? "mobile-featured-card active" : "mobile-featured-card"}>
              <div className="mfc-icon" style={{ background: 'rgba(185, 28, 28, 0.15)', color: '#b91c1c' }}>🎖️</div>
              <div className="mfc-info">
                <div className="mfc-title">Kiểm Điểm Mẫu 02B (Cá Nhân)</div>
                <div className="mfc-desc">Dành cho viên chức, giảng viên, AI hỗ trợ</div>
              </div>
            </NavLink>

            <NavLink to="/ban-kiem-diem-dang-vien-mau-02c" className={({isActive}) => isActive ? "mobile-featured-card active" : "mobile-featured-card"}>
              <div className="mfc-icon" style={{ background: 'rgba(185, 28, 28, 0.15)', color: '#b91c1c' }}>🎓</div>
              <div className="mfc-info">
                <div className="mfc-title">Kiểm Điểm Mẫu 02C (HSSV)</div>
                <div className="mfc-desc">Dành cho Đảng viên là học sinh sinh viên</div>
              </div>
            </NavLink>

            <NavLink to="/ban-cam-ket-tu-duong-ren-luyen-dang-vien" className={({isActive}) => isActive ? "mobile-featured-card active" : "mobile-featured-card"}>
              <div className="mfc-icon" style={{ background: 'rgba(185, 28, 28, 0.15)', color: '#b91c1c' }}>✍️</div>
              <div className="mfc-info">
                <div className="mfc-title">Cam Kết Tu Dưỡng Đảng Viên</div>
                <div className="mfc-desc">Cam kết đầu năm, AI soạn 5 mục</div>
              </div>
            </NavLink>

            <NavLink to="/bo-sung-ho-so-dang-vien" className={({isActive}) => isActive ? "mobile-featured-card active" : "mobile-featured-card"}>
              <div className="mfc-icon" style={{ background: 'rgba(185, 28, 28, 0.15)', color: '#b91c1c' }}>📋</div>
              <div className="mfc-info">
                <div className="mfc-title">Bổ Sung Hồ Sơ ĐV (Mẫu 3)</div>
                <div className="mfc-desc">Chuẩn hóa chữ K, xuất Word & PDF</div>
              </div>
            </NavLink>
          </div>

          <div className="mobile-section-heading">
            <span>🎓 Giảng Dạy & Lớp Học</span>
            <span className="mobile-section-tag">Khuyên Dùng</span>
          </div>
          <div className="mobile-featured-grid">
            <NavLink to="/dau-truong-live" className={({isActive}) => isActive ? "mobile-featured-card active" : "mobile-featured-card"}>
              <div className="mfc-icon" style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444' }}>⚡</div>
              <div className="mfc-info">
                <div className="mfc-title">Đấu Trường Live <span className="mfc-badge" style={{ background: '#ef4444' }}>HOT</span></div>
                <div className="mfc-desc">Kahoot đố vui trực tiếp, máy chiếu</div>
              </div>
            </NavLink>

            <NavLink to="/ky-ten-pdf" className={({isActive}) => isActive ? "mobile-featured-card active" : "mobile-featured-card"}>
              <div className="mfc-icon" style={{ background: 'rgba(99, 102, 241, 0.15)', color: '#6366f1' }}>✍️</div>
              <div className="mfc-info">
                <div className="mfc-title">Ký Tên PDF <span className="mfc-badge" style={{ background: '#6366f1' }}>MỚI</span></div>
                <div className="mfc-desc">Vẽ tay, tải ảnh lọc nền, chèn ngày</div>
              </div>
            </NavLink>

            <NavLink to="/hoi-dap-pdf-ai" className={({isActive}) => isActive ? "mobile-featured-card active" : "mobile-featured-card"}>
              <div className="mfc-icon" style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#2563eb' }}>🤖</div>
              <div className="mfc-info">
                <div className="mfc-title">Hỏi Đáp PDF AI <span className="mfc-badge" style={{ background: '#2563eb' }}>MỚI</span></div>
                <div className="mfc-desc">Đọc hiểu giáo trình, tạo trắc nghiệm</div>
              </div>
            </NavLink>

            <NavLink to="/quan-ly-diem-danh" className={({isActive}) => isActive ? "mobile-featured-card active" : "mobile-featured-card"}>
              <div className="mfc-icon bg-emerald">📍</div>
              <div className="mfc-info">
                <div className="mfc-title">Điểm Danh QR</div>
                <div className="mfc-desc">Chống chụp màn hình, GPS</div>
              </div>
            </NavLink>

            <NavLink to="/bang-vinh-danh" className={({isActive}) => isActive ? "mobile-featured-card active" : "mobile-featured-card"}>
              <div className="mfc-icon bg-amber" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>🏆</div>
              <div className="mfc-info">
                <div className="mfc-title">Bảng Vinh Danh</div>
                <div className="mfc-desc">Tích điểm, Top 1-2-3, Huy hiệu</div>
              </div>
            </NavLink>

            <NavLink to="/quan-ly-thi-trac-nghiem" className={({isActive}) => isActive ? "mobile-featured-card active" : "mobile-featured-card"}>
              <div className="mfc-icon bg-violet">📝</div>
              <div className="mfc-info">
                <div className="mfc-title">Thi Trắc Nghiệm</div>
                <div className="mfc-desc">Tự luận, thực hành, tự chấm</div>
              </div>
            </NavLink>

            <NavLink to="/soan-de-thi-ai" className={({isActive}) => isActive ? "mobile-featured-card active" : "mobile-featured-card"}>
              <div className="mfc-icon bg-indigo">✨</div>
              <div className="mfc-info">
                <div className="mfc-title">Soạn Đề AI</div>
                <div className="mfc-desc">Bóc tách giáo trình ra đề</div>
              </div>
            </NavLink>

            <NavLink to="/kich-ban-video-ai" className={({isActive}) => isActive ? "mobile-featured-card active" : "mobile-featured-card"}>
              <div className="mfc-icon" style={{ background: 'rgba(244, 63, 94, 0.15)', color: '#f43f5e' }}>🎬</div>
              <div className="mfc-info">
                <div className="mfc-title">Kịch Bản Video AI</div>
                <div className="mfc-desc">Phân cảnh 6-10s liền mạch</div>
              </div>
            </NavLink>

            <NavLink to="/ai-podcast-studio" className={({isActive}) => isActive ? "mobile-featured-card active" : "mobile-featured-card"}>
              <div className="mfc-icon" style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#9333ea' }}>🎙️</div>
              <div className="mfc-info">
                <div className="mfc-title">AI Podcast Studio <span className="mfc-badge" style={{ background: '#9333ea' }}>MỚI</span></div>
                <div className="mfc-desc">Đối thoại 2 người & Nhạc Lofi</div>
              </div>
            </NavLink>

            <NavLink to="/the-ghi-nho-flashcard" className={({isActive}) => isActive ? "mobile-featured-card active" : "mobile-featured-card"}>
              <div className="mfc-icon bg-blue">📇</div>
              <div className="mfc-info">
                <div className="mfc-title">Flashcards AI</div>
                <div className="mfc-desc">Ôn bài, trắc nghiệm nhanh</div>
              </div>
            </NavLink>
          </div>

          <div className="mobile-section-heading" style={{ marginTop: '0.5rem' }}>
            <span>📄 Danh Mục Công Cụ Khác</span>
          </div>

          <div className="mobile-links-grid">
            <NavLink to="/bo-loc-anh" className={({isActive}) => isActive ? "nav-link active font-medium text-purple-600" : "nav-link font-medium text-purple-600"}>Bộ Lọc Màu</NavLink>
            <NavLink to="/ghep-anh-nghe-thuat" className={({isActive}) => isActive ? "nav-link active font-medium text-emerald-600" : "nav-link font-medium text-emerald-600"}>Ghép Ảnh Collage</NavLink>
            <NavLink to="/pdf-editor" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Chỉnh sửa PDF</NavLink>
            <NavLink to="/pdf-merge-split" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Nối tách PDF</NavLink>
            <NavLink to="/xoa-trang-pdf" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Xóa trang PDF</NavLink>
            <NavLink to="/pdf-compare" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>So sánh PDF</NavLink>
            <NavLink to="/pdf-compressor" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Nén PDF</NavLink>
            <NavLink to="/pdf-to-image" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>PDF sang Ảnh</NavLink>
            <NavLink to="/jpg-sang-pdf" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>JPG sang PDF</NavLink>
            <NavLink to="/dong-dau-pdf" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Đóng Dấu PDF</NavLink>
            <NavLink to="/bao-mat-pdf" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Bảo mật PDF</NavLink>
            <NavLink to="/image-converter" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Đổi Đuôi Ảnh</NavLink>
            <NavLink to="/image-compressor" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Nén Ảnh</NavLink>
            <NavLink to="/crop-anh" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Crop ảnh</NavLink>
            <NavLink to="/resize-anh" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Resize ảnh</NavLink>
            <NavLink to="/tang-do-net-anh" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Tăng độ nét</NavLink>
            <NavLink to="/xoa-nen-mau" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Xóa Nền Màu</NavLink>
            <NavLink to="/tao-anh-ai" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Tạo Ảnh AI</NavLink>
            <NavLink to="/tao-anh-the" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Ảnh Thẻ AI</NavLink>
            <NavLink to="/tao-khung" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Khung Hình</NavLink>
            <NavLink to="/xuat-ma-nhung" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Xuất Mã Nhúng</NavLink>
            <NavLink to="/anh-tuong-tac-hotspot" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Ảnh Tương Tác</NavLink>
            <NavLink to="/vong-quay-lop-hoc" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Vòng Quay</NavLink>
            <NavLink to="/phieu-bai-tap-tuong-tac" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Phiếu Bài Tập</NavLink>
            <NavLink to="/tinh-huong-phan-nhanh" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Tình Huống Phân Nhánh</NavLink>
            <NavLink to="/qr-link" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>QR & Link</NavLink>
            <NavLink to="/xoa-dau-tieng-viet" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Xóa Dấu File</NavLink>
            <NavLink to="/sao-chep-drive" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Sao chép Drive</NavLink>
            <NavLink to="/cat-ghep-am-thanh" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Cắt Ghép Audio</NavLink>
            <NavLink to="/doc-van-ban" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Đọc Văn Bản</NavLink>
            <NavLink to="/tai-video-am-thanh" className={({isActive}) => isActive ? "nav-link active font-medium text-rose-600" : "nav-link font-medium text-rose-600"}>Tải Video / MP3</NavLink>
            <NavLink to="/quay-man-hinh" className={({isActive}) => isActive ? "nav-link active font-medium text-rose-600" : "nav-link font-medium text-rose-600"}>🎥 Quay Màn Hình</NavLink>
            <NavLink to="/cat-video" className={({isActive}) => isActive ? "nav-link active font-medium text-rose-600" : "nav-link font-medium text-rose-600"}>✂️ Cắt Video</NavLink>
            <NavLink to="/tao-ma-qr-nang-cao" className={({isActive}) => isActive ? "nav-link active font-medium text-blue-600" : "nav-link font-medium text-blue-600"}>🔲 QR Nâng Cao</NavLink>
          </div>

          {user && (
            <div className="mobile-auth-footer">
              <div className="nav-divider" style={{ margin: '0.75rem 0' }}></div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.5rem' }}>
                <NavLink to="/thong-tin-ca-nhan" onClick={() => setIsMobileMenuOpen(false)} className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
                  <User size={15} style={{ marginRight: '0.35rem' }} /> Cá nhân
                </NavLink>
                {user.role === 'ADMIN' && (
                  <NavLink to="/admin" onClick={() => setIsMobileMenuOpen(false)} className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
                    Quản trị
                  </NavLink>
                )}
                {(!user.role || user.role === 'USER') && (
                  <NavLink to="/dashboard" onClick={() => setIsMobileMenuOpen(false)} className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
                    Bảng điều khiển
                  </NavLink>
                )}
                <button 
                  onClick={() => { setIsMobileMenuOpen(false); logout(); }} 
                  className="nav-link logout-btn" 
                  style={{ color: '#ef4444' }}
                >
                  Đăng xuất
                </button>
              </div>
            </div>
          )}
        </nav>

        {/* Auth Links - Desktop Only */}
        <div className="desktop-auth-links" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
          {/* Quick Search Icon Button on Desktop */}
          <button
            type="button"
            className="navbar-icon-btn"
            onClick={() => setIsSearchOpen(true)}
            title="Tìm kiếm nhanh công cụ (Ctrl+K hoặc ⌘K)"
            aria-label="Tìm kiếm nhanh công cụ"
          >
            <Search size={16} />
          </button>

          {/* Share Current App / Page Icon Button */}
          <button
            type="button"
            className="navbar-icon-btn navbar-icon-btn-share"
            onClick={() => setIsShareOpen(true)}
            title="Chia sẻ ứng dụng / trang hiện tại"
            aria-label="Chia sẻ trang hiện tại"
          >
            <Share2 size={16} />
          </button>

          {user ? (
            <>
              {/* Subscription Pill */}
              <button
                type="button"
                onClick={() => setIsSubscriptionModalOpen(true)}
                title="Bấm để xem thông tin gói cước và gia hạn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.32rem',
                  padding: '0.3rem 0.62rem',
                  borderRadius: '9999px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: isExpired ? '1px solid #f87171' : user.isLifetime ? '1px solid #34d399' : '1px solid #93c5fd',
                  background: isExpired ? '#fef2f2' : user.isLifetime ? '#ecfdf5' : '#eff6ff',
                  color: isExpired ? '#dc2626' : user.isLifetime ? '#059669' : '#1d4ed8',
                  transition: 'all 0.2s',
                  whiteSpace: 'nowrap'
                }}
              >
                <Crown size={14} />
                {user.isLifetime ? 'Vĩnh Viễn' : isExpired ? 'Hết hạn' : `${remainingDays} ngày`}
              </button>

              <NavLink
                to="/thong-tin-ca-nhan"
                className={({isActive}) => `navbar-icon-btn ${isActive ? 'active' : ''}`}
                title="Thông tin cá nhân & đổi mật khẩu"
                aria-label="Thông tin cá nhân"
              >
                <User size={16} />
              </NavLink>

              {user.role === 'ADMIN' && (
                <NavLink
                  to="/admin"
                  className={({isActive}) => `navbar-icon-btn ${isActive ? 'active' : ''}`}
                  title="Quản trị hệ thống"
                  aria-label="Quản trị hệ thống"
                >
                  <ShieldCheck size={16} />
                </NavLink>
              )}

              {(!user.role || user.role === 'USER') && (
                <NavLink
                  to="/dashboard"
                  className={({isActive}) => `navbar-icon-btn ${isActive ? 'active' : ''}`}
                  title="Bảng điều khiển của tôi"
                  aria-label="Bảng điều khiển"
                >
                  <LayoutDashboard size={16} />
                </NavLink>
              )}

              <button
                type="button"
                onClick={logout}
                className="navbar-icon-btn navbar-icon-btn-logout"
                title="Đăng xuất"
                aria-label="Đăng xuất"
              >
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <NavLink to="/login" className="btn btn-primary" style={{ padding: '0.45rem 0.9rem', borderRadius: '0.5rem', fontWeight: 600, fontSize: '0.84rem', whiteSpace: 'nowrap' }}>Đăng nhập</NavLink>
          )}
        </div>

        {/* Mobile Status + Menu Trigger Area */}
        <div className="mobile-header-right" style={{ display: 'none', alignItems: 'center', gap: '0.4rem' }}>
          {/* Mobile Search Icon Button */}
          <button
            type="button"
            className="mobile-search-icon-btn"
            onClick={() => setIsSearchOpen(true)}
            aria-label="Tìm kiếm công cụ"
          >
            <Search size={19} />
          </button>

          {/* Mobile Share Icon Button */}
          <button
            type="button"
            className="mobile-search-icon-btn"
            onClick={() => setIsShareOpen(true)}
            aria-label="Chia sẻ trang hiện tại"
            title="Chia sẻ"
          >
            <Share2 size={18} />
          </button>

          {user && (
            <button
              type="button"
              onClick={() => setIsSubscriptionModalOpen(true)}
              title="Bấm để xem thông tin gói cước và gia hạn"
              className="mobile-status-pill"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.28rem 0.6rem',
                borderRadius: '9999px',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
                border: isExpired ? '1px solid #f87171' : user.isLifetime ? '1px solid #34d399' : '1px solid #93c5fd',
                background: isExpired ? '#fef2f2' : user.isLifetime ? '#ecfdf5' : '#eff6ff',
                color: isExpired ? '#dc2626' : user.isLifetime ? '#059669' : '#1d4ed8',
                whiteSpace: 'nowrap'
              }}
            >
              <Crown size={13} />
              <span>{user.isLifetime ? 'Vĩnh Viễn' : isExpired ? 'Hết hạn' : `${remainingDays} ngày`}</span>
            </button>
          )}

          <button className="mobile-menu-btn" onClick={toggleMobileMenu} aria-label="Toggle navigation menu">
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      <SubscriptionModal 
        isOpen={isSubscriptionModalOpen} 
        onClose={() => setIsSubscriptionModalOpen(false)} 
      />

      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />

      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
      />
    </header>
  );
};

export default Navbar;
