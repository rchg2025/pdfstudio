import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import {
  PlusCircle, Trash2, ExternalLink, Image as ImageIcon, Crown,
  LayoutDashboard, FileQuestion, BookOpen, QrCode, Trophy, Swords, FolderUp,
  MessageSquareText, User as UserIcon, Menu, PanelLeftClose, PanelLeftOpen,
  X, RefreshCw, Lock, Unlock, ChevronLeft, ChevronRight, Sparkles, Link2
} from 'lucide-react';
import { useNotification } from '../contexts/NotificationContext';
import SubscriptionModal from '../components/SubscriptionModal';
import './Admin.css';

const MY_APP_KEYS = ['quizzes', 'syllabuses', 'attendance', 'practices', 'leaderboards', 'battles', 'pdfchats', 'urls'] as const;
type MyAppKey = typeof MY_APP_KEYS[number];

const MY_APP_META: Record<MyAppKey, {
  title: string;
  subtitle: string;
  appRoute: string;
  appLabel: string;
  hasToggleOpen: boolean;
}> = {
  quizzes: {
    title: 'Đề Thi Trắc Nghiệm Của Tôi',
    subtitle: 'Quản lý các gói đề thi và xem số lượng bài nộp của học viên',
    appRoute: '/quan-ly-thi-trac-nghiem',
    appLabel: 'Mở Quản lý Đề thi',
    hasToggleOpen: true,
  },
  syllabuses: {
    title: 'Đề Cương & Soạn Đề AI',
    subtitle: 'Quản lý danh mục đề cương học phần đã lưu của bạn',
    appRoute: '/soan-de-thi-ai',
    appLabel: 'Mở Soạn đề AI',
    hasToggleOpen: false,
  },
  attendance: {
    title: 'Điểm Danh QR Động',
    subtitle: 'Quản lý các buổi điểm danh QR và lượt check-in đã tạo',
    appRoute: '/quan-ly-diem-danh',
    appLabel: 'Mở Điểm danh QR',
    hasToggleOpen: true,
  },
  leaderboards: {
    title: 'Bảng Vinh Danh & Tích Điểm',
    subtitle: 'Quản lý các lớp học, nhóm thi đua và bảng điểm học viên',
    appRoute: '/bang-vinh-danh',
    appLabel: 'Mở Bảng vinh danh',
    hasToggleOpen: false,
  },
  battles: {
    title: 'Đấu Trường Live (Quiz Battle)',
    subtitle: 'Quản lý các phòng thi đấu trực tiếp của bạn',
    appRoute: '/dau-truong-live',
    appLabel: 'Mở Đấu trường Live',
    hasToggleOpen: false,
  },
  pdfchats: {
    title: 'Hỏi Đáp Tài Liệu PDF AI',
    subtitle: 'Quản lý các phiên phân tích và hỏi đáp tài liệu PDF đã lưu',
    appRoute: '/hoi-dap-pdf-ai',
    appLabel: 'Mở Hỏi đáp PDF AI',
    hasToggleOpen: false,
  },
  urls: {
    title: 'Link Rút Gọn (QR) Của Tôi',
    subtitle: 'Quản lý các liên kết rút gọn bạn đã tạo khi đăng nhập',
    appRoute: '/qr-link',
    appLabel: 'Tạo Link Mới',
    hasToggleOpen: true,
  },
  practices: {
    title: 'Nộp Bài Thực Hành Sinh Viên',
    subtitle: 'Quản lý các đợt thu bài và sản phẩm thực hành sinh viên đã nộp lên Google Drive',
    appRoute: '/nop-bai-thuc-hanh',
    appLabel: 'Mở Nộp Bài Thực Hành',
    hasToggleOpen: true,
  }
};

export default function Dashboard() {
  const { user, token, isExpired, remainingDays } = useAuth();
  const { showToast, showConfirm } = useNotification();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<string>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [overviewStats, setOverviewStats] = useState<any>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  // States cho Khung hình
  const [frames, setFrames] = useState<any[]>([]);
  const [loadingFrames, setLoadingFrames] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const itemsPerPage = 9;

  // States cho các ứng dụng lưu dữ liệu khác
  const [appRecords, setAppRecords] = useState<any[]>([]);
  const [loadingAppRecords, setLoadingAppRecords] = useState(false);
  const [appSearchQuery, setAppSearchQuery] = useState('');
  const [appPage, setAppPage] = useState(1);
  const appItemsPerPage = 10;

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchOverview();
    fetchFrames();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    if (activeTab === 'overview') fetchOverview();
    if (activeTab === 'frames') fetchFrames();
    if (MY_APP_KEYS.includes(activeTab as MyAppKey)) {
      setAppSearchQuery('');
      setAppPage(1);
      fetchMyAppRecords(activeTab as MyAppKey);
    }
  }, [activeTab]);

  const fetchOverview = async () => {
    setLoadingOverview(true);
    try {
      const res = await fetch('/api/utils/my-apps?overview=1', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) setOverviewStats(await res.json());
    } catch (e) {
      console.error('Lỗi tải thống kê cá nhân:', e);
    } finally {
      setLoadingOverview(false);
    }
  };

  const fetchFrames = async () => {
    setLoadingFrames(true);
    try {
      const res = await fetch('/api/frames', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setFrames(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingFrames(false);
    }
  };

  const fetchMyAppRecords = async (appKey: MyAppKey) => {
    setLoadingAppRecords(true);
    try {
      const res = await fetch(`/api/utils/my-apps?app=${appKey}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setAppRecords(await res.json());
      } else {
        setAppRecords([]);
      }
    } catch (e) {
      console.error('Lỗi tải dữ liệu ứng dụng:', e);
      setAppRecords([]);
    } finally {
      setLoadingAppRecords(false);
    }
  };

  const handleToggleAppOpen = async (appKey: MyAppKey, item: any) => {
    try {
      const res = await fetch('/api/utils/my-apps', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ app: appKey, id: String(item.id), isOpen: !(item.isOpen ?? item.is_active !== false) })
      });
      if (res.ok) {
        const nextState = !(item.isOpen ?? item.is_active !== false);
        showToast(`Đã ${nextState ? 'kích hoạt' : 'tạm ngưng'} thành công`, 'success');
        setAppRecords(prev => prev.map(r => r.id === item.id ? { ...r, isOpen: nextState, is_active: nextState } : r));
      } else {
        showToast('Không thể cập nhật trạng thái', 'error');
      }
    } catch {
      showToast('Lỗi kết nối máy chủ', 'error');
    }
  };

  const handleDeleteAppRecord = (appKey: MyAppKey, id: string, label: string) => {
    showConfirm(`Bạn có chắc chắn muốn xóa vĩnh viễn "${label}"?`, async () => {
      try {
        const res = await fetch(`/api/utils/my-apps?app=${appKey}&id=${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok) {
          showToast(data.message || 'Đã xóa thành công', 'success');
          setAppRecords(prev => prev.filter(r => r.id !== id));
          fetchOverview();
        } else {
          showToast(data.message || 'Xóa thất bại', 'error');
        }
      } catch {
        showToast('Lỗi kết nối máy chủ', 'error');
      }
    });
  };

  const deleteFrame = (id: string) => {
    showConfirm('Bạn có chắc chắn muốn xóa khung hình này? Khách hàng sẽ không thể truy cập vào link khung hình này nữa.', async () => {
      try {
        const res = await fetch(`/api/frames?id=${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          fetchFrames();
          fetchOverview();
          if (currentPage > 1 && frames.length % itemsPerPage === 1) {
            setCurrentPage(currentPage - 1);
          }
          showToast('Xóa khung hình thành công', 'success');
        } else {
          const data = await res.json();
          showToast(data.message || 'Lỗi khi xóa khung hình', 'error');
        }
      } catch (e) {
        console.error(e);
        showToast('Lỗi khi xóa khung hình', 'error');
      }
    });
  };

  const getThumbnailUrl = (imageUrlStr: string) => {
    try {
      const parsed = JSON.parse(imageUrlStr);
      let url = Array.isArray(parsed) && parsed.length > 0 ? parsed[0] : imageUrlStr;
      if (url.includes('/uc?id=')) url = url.replace('/uc?id=', '/thumbnail?id=') + '&sz=w500';
      return url;
    } catch {
      let url = imageUrlStr;
      if (url.includes('/uc?id=')) url = url.replace('/uc?id=', '/thumbnail?id=') + '&sz=w500';
      return url;
    }
  };

  const selectMenuTab = (tabId: string) => {
    setActiveTab(tabId);
    setMobileDrawerOpen(false);
  };

  const USER_MENU_GROUPS = [
    {
      groupTitle: 'Không gian cá nhân',
      items: [
        { id: 'overview', label: 'Tổng Quan Của Tôi', icon: LayoutDashboard, badge: null },
      ]
    },
    {
      groupTitle: 'Dịch vụ lưu dữ liệu',
      items: [
        { id: 'frames', label: 'Khung Hình & Ghép Ảnh', icon: ImageIcon, badge: overviewStats?.framesCount ?? frames.length },
        { id: 'quizzes', label: 'Đề Thi Trắc Nghiệm', icon: FileQuestion, badge: overviewStats?.quizzesCount ?? null },
        { id: 'syllabuses', label: 'Đề Cương & Soạn Đề AI', icon: BookOpen, badge: overviewStats?.syllabusesCount ?? null },
        { id: 'attendance', label: 'Điểm Danh QR Động', icon: QrCode, badge: overviewStats?.attendanceCount ?? null },
        { id: 'practices', label: 'Nộp Bài Thực Hành', icon: FolderUp, badge: overviewStats?.practicesCount ?? null },
        { id: 'leaderboards', label: 'Bảng Vinh Danh', icon: Trophy, badge: overviewStats?.leaderboardsCount ?? null },
        { id: 'battles', label: 'Đấu Trường Live', icon: Swords, badge: overviewStats?.battlesCount ?? null },
        { id: 'pdfchats', label: 'Hỏi Đáp PDF AI', icon: MessageSquareText, badge: overviewStats?.pdfChatsCount ?? null },
        { id: 'urls', label: 'Link Rút Gọn (QR)', icon: Link2, badge: overviewStats?.urlsCount ?? null },
      ]
    }
  ];

  const currentMenuMeta = USER_MENU_GROUPS.flatMap(g => g.items).find(i => i.id === activeTab);

  const filteredAppRecords = appRecords.filter((item: any) => {
    const q = appSearchQuery.trim().toLowerCase();
    if (!q) return true;
    const haystack = [
      item.title, item.name, item.fileName, item.subject, item.className,
      item.schoolName, item.departmentName, item.code, item.pinCode,
      item.alias, item.original_url
    ].filter(Boolean).join(' ').toLowerCase();
    return haystack.includes(q);
  });

  const paginatedAppRecords = filteredAppRecords.slice((appPage - 1) * appItemsPerPage, appPage * appItemsPerPage);
  const totalAppPages = Math.ceil(filteredAppRecords.length / appItemsPerPage);

  const getMyAppItemUrl = (appKey: MyAppKey, item: any) => {
    switch (appKey) {
      case 'quizzes': return `/quan-ly-thi-trac-nghiem?quizId=${encodeURIComponent(item.id)}`;
      case 'syllabuses': return `/soan-de-thi-ai?subjectId=${encodeURIComponent(item.id)}`;
      case 'attendance': return `/quan-ly-diem-danh?sessionId=${encodeURIComponent(item.id)}`;
      case 'leaderboards': return `/bang-vinh-danh?groupId=${encodeURIComponent(item.id)}`;
      case 'battles': return `/dau-truong-live/${encodeURIComponent(item.id)}`;
      case 'pdfchats': return `/hoi-dap-pdf-ai?sessionId=${encodeURIComponent(item.id)}`;
      case 'practices': return `/nop-bai-thuc-hanh?assignmentId=${encodeURIComponent(item.id)}`;
      case 'urls': return `/${encodeURIComponent(item.alias)}`;
    }
  };

  return (
    <div className="animate-fade-in" style={{ width: '100%' }}>
      {/* Mobile Drawer Backdrop */}
      <div
        className={`admin-drawer-backdrop ${mobileDrawerOpen ? 'open' : ''}`}
        onClick={() => setMobileDrawerOpen(false)}
      />

      <div className="admin-shell">
        {/* SliderMenu Sidebar */}
        <aside className={`admin-sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${mobileDrawerOpen ? 'mobile-open' : ''}`}>
          <div className="admin-sidebar-header">
            <div className="admin-brand">
              <div className="admin-brand-icon">
                <Sparkles size={19} />
              </div>
              <div className="admin-brand-text">
                <span className="admin-brand-title">Không Gian Của Tôi</span>
                <span className="admin-brand-sub">{user?.name || user?.email}</span>
              </div>
            </div>

            <button
              type="button"
              className="admin-collapse-btn desktop-only"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              title={sidebarCollapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
            >
              {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            </button>

            <button
              type="button"
              className="admin-collapse-btn"
              style={{ display: mobileDrawerOpen ? 'flex' : 'none' }}
              onClick={() => setMobileDrawerOpen(false)}
              title="Đóng menu"
            >
              <X size={16} />
            </button>
          </div>

          <nav className="admin-sidebar-scroll" aria-label="Menu người dùng">
            {USER_MENU_GROUPS.map((group) => (
              <div key={group.groupTitle} className="admin-nav-group">
                <div className="admin-nav-group-title" title={group.groupTitle}>
                  {sidebarCollapsed ? '•••' : group.groupTitle}
                </div>
                {group.items.map((item) => {
                  const IconComp = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectMenuTab(item.id)}
                      className={`admin-nav-item ${isActive ? 'active' : ''}`}
                      title={item.label}
                    >
                      <span className="admin-nav-item-left">
                        <IconComp size={18} style={{ flexShrink: 0 }} />
                        <span className="admin-nav-label">{item.label}</span>
                      </span>
                      {item.badge !== null && item.badge !== undefined && (
                        <span className="admin-nav-badge">{item.badge}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}

            <div className="admin-nav-group">
              <div className="admin-nav-group-title">
                {sidebarCollapsed ? '•••' : 'Tài khoản'}
              </div>
              <Link
                to="/thong-tin-ca-nhan"
                className="admin-nav-item"
                style={{ textDecoration: 'none' }}
                title="Thông tin cá nhân"
              >
                <span className="admin-nav-item-left">
                  <UserIcon size={18} style={{ flexShrink: 0 }} />
                  <span className="admin-nav-label">Thông Tin Cá Nhân</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setIsSubModalOpen(true)}
                className="admin-nav-item"
                title="Gói cước & Gia hạn"
              >
                <span className="admin-nav-item-left">
                  <Crown size={18} style={{ flexShrink: 0, color: '#d97706' }} />
                  <span className="admin-nav-label">Gói Cước & Gia Hạn</span>
                </span>
              </button>
            </div>
          </nav>
        </aside>

        {/* Main Workspace */}
        <div className="admin-workspace">
          {/* Topbar */}
          <div className="admin-topbar">
            <div className="admin-topbar-left">
              <button
                type="button"
                className="admin-mobile-menu-btn"
                onClick={() => setMobileDrawerOpen(true)}
                aria-label="Mở menu điều hướng"
              >
                <Menu size={20} />
              </button>
              <div>
                <h1 className="admin-page-title">{currentMenuMeta?.label || 'Bảng Điều Khiển'}</h1>
                <p className="admin-page-subtitle">
                  {MY_APP_KEYS.includes(activeTab as MyAppKey)
                    ? MY_APP_META[activeTab as MyAppKey].subtitle
                    : `Xin chào, ${user?.name || user?.email}! Quản lý toàn bộ dữ liệu dịch vụ của bạn tại một nơi.`}
                </p>
              </div>
            </div>

            {activeTab === 'frames' && (
              <button
                onClick={() => navigate('/tao-khung')}
                className="btn btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.5rem 1rem', fontSize: '0.85rem' }}
              >
                <PlusCircle size={16} /> Tạo khung hình mới
              </button>
            )}
            {MY_APP_KEYS.includes(activeTab as MyAppKey) && (
              <Link
                to={MY_APP_META[activeTab as MyAppKey].appRoute}
                className="btn btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.5rem 1rem', fontSize: '0.85rem', textDecoration: 'none' }}
              >
                <ExternalLink size={15} /> {MY_APP_META[activeTab as MyAppKey].appLabel}
              </Link>
            )}
          </div>

          <div className="admin-content-area">
            {/* TAB: OVERVIEW */}
            {activeTab === 'overview' && (
              <div>
                {/* Thẻ Thời Gian Sử Dụng & Gói Cước */}
                <div
                  className="glass-card"
                  style={{
                    marginBottom: '1.75rem',
                    padding: '1.35rem 1.75rem',
                    borderRadius: '18px',
                    background: isExpired
                      ? 'linear-gradient(135deg, rgba(239, 68, 68, 0.05) 0%, rgba(245, 158, 11, 0.05) 100%)'
                      : 'linear-gradient(135deg, rgba(26, 115, 232, 0.06) 0%, rgba(16, 185, 129, 0.05) 100%)',
                    border: isExpired ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(26, 115, 232, 0.22)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1.25rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.15rem', minWidth: '260px' }}>
                    <div
                      style={{
                        width: '50px',
                        height: '50px',
                        borderRadius: '14px',
                        background: isExpired ? '#fee2e2' : user?.isLifetime ? '#d1fae5' : '#e8f0fe',
                        color: isExpired ? '#dc2626' : user?.isLifetime ? '#059669' : '#1a73e8',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Crown size={26} />
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                          {user?.isLifetime ? 'Gói Thành Viên Trọn Đời (Lifetime)' : user?.subscriptionPlan === 'TRIAL_30D' ? 'Gói Dùng Thử Miễn Phí (30 Ngày)' : 'Gói Thành Viên Tiêu Chuẩn'}
                        </span>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            padding: '0.15rem 0.6rem',
                            borderRadius: '9999px',
                            background: isExpired ? '#fef2f2' : '#ecfdf5',
                            color: isExpired ? '#dc2626' : '#059669',
                            border: isExpired ? '1px solid #fca5a5' : '1px solid #6ee7b7'
                          }}
                        >
                          {isExpired ? 'Hết hạn' : 'Đang hoạt động'}
                        </span>
                      </div>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem', margin: 0 }}>
                        {user?.isLifetime ? (
                          <span>Toàn quyền sử dụng vĩnh viễn tất cả công cụ và tính năng trên hệ thống.</span>
                        ) : isExpired ? (
                          <span style={{ color: '#dc2626', fontWeight: 600 }}>Tài khoản của bạn đã hết hạn dùng. Vui lòng gia hạn để tiếp tục sử dụng.</span>
                        ) : (
                          <span>Thời hạn sử dụng còn lại: <strong>{remainingDays} ngày</strong> (hết hạn ngày {user?.subscriptionExpiresAt ? new Date(user.subscriptionExpiresAt).toLocaleDateString('vi-VN') : '---'})</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setIsSubModalOpen(true)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.68rem 1.35rem',
                      borderRadius: '999px',
                      fontWeight: 700,
                      background: isExpired ? '#dc2626' : undefined
                    }}
                  >
                    <Crown size={17} />
                    {isExpired ? 'Gia Hạn Ngay' : 'Mua Thêm Ngày / Nâng Cấp'}
                  </button>
                </div>

                {/* Lưới Thẻ KPI Dịch Vụ Lưu Trữ Dữ Liệu */}
                <div className="glass-card" style={{ padding: '1.5rem 1.75rem', borderRadius: '18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
                    <div>
                      <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                        Dịch Vụ Đang Lưu Trữ Dữ Liệu Của Bạn
                      </h2>
                      <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                        Nhấp vào từng dịch vụ để xem, đóng/mở hoặc quản lý dữ liệu đã lưu.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={fetchOverview}
                      disabled={loadingOverview}
                      className="btn"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: 'var(--bg-primary)', border: '1px solid var(--border)', color: 'var(--text-primary)', padding: '0.45rem 0.9rem', borderRadius: '999px', fontSize: '0.825rem', fontWeight: 600 }}
                    >
                      <RefreshCw size={14} className={loadingOverview ? 'animate-spin' : ''} /> Làm mới
                    </button>
                  </div>

                  <div className="m3-kpi-grid" style={{ marginBottom: 0 }}>
                    {[
                      { tab: 'frames', label: 'Khung Hình Của Tôi', value: overviewStats?.framesCount ?? frames.length, sub: 'Chiến dịch ghép khung ảnh', icon: ImageIcon, bg: '#fce7f3', color: '#db2777' },
                      { tab: 'quizzes', label: 'Đề Thi Trắc Nghiệm', value: overviewStats?.quizzesCount ?? 0, sub: `${overviewStats?.quizSubmissionsCount ?? 0} bài đã nộp`, icon: FileQuestion, bg: '#ede9fe', color: '#7c3aed' },
                      { tab: 'syllabuses', label: 'Đề Cương AI', value: overviewStats?.syllabusesCount ?? 0, sub: 'Môn học & ma trận đề thi', icon: BookOpen, bg: '#dcfce7', color: '#16a34a' },
                      { tab: 'attendance', label: 'Điểm Danh QR Động', value: overviewStats?.attendanceCount ?? 0, sub: `${overviewStats?.attendanceRecordsCount ?? 0} lượt điểm danh`, icon: QrCode, bg: '#e0f2fe', color: '#0284c7' },
                      { tab: 'practices', label: 'Nộp Bài Thực Hành', value: overviewStats?.practicesCount ?? 0, sub: `${overviewStats?.practiceSubmissionsCount ?? 0} bài đã nộp`, icon: FolderUp, bg: '#dbeafe', color: '#2563eb' },
                      { tab: 'leaderboards', label: 'Bảng Vinh Danh', value: overviewStats?.leaderboardsCount ?? 0, sub: `${overviewStats?.studentsCount ?? 0} học viên tích điểm`, icon: Trophy, bg: '#ffedd5', color: '#ea580c' },
                      { tab: 'battles', label: 'Đấu Trường Live', value: overviewStats?.battlesCount ?? 0, sub: 'Phòng thi đấu trực tiếp', icon: Swords, bg: '#fee2e2', color: '#dc2626' },
                      { tab: 'pdfchats', label: 'Hỏi Đáp PDF AI', value: overviewStats?.pdfChatsCount ?? 0, sub: 'Phiên phân tích tài liệu', icon: MessageSquareText, bg: '#f3e8ff', color: '#9333ea' },
                      { tab: 'urls', label: 'Link Rút Gọn (QR)', value: overviewStats?.urlsCount ?? 0, sub: 'Liên kết ngắn & mã QR', icon: Link2, bg: '#f1f5f9', color: '#475569' },
                    ].map(card => {
                      const IconComp = card.icon;
                      return (
                        <div key={card.tab} className="m3-kpi-card" onClick={() => selectMenuTab(card.tab)}>
                          <div>
                            <div className="m3-kpi-value">{card.value}</div>
                            <div className="m3-kpi-label">{card.label}</div>
                            <div className="m3-kpi-sub">{card.sub}</div>
                          </div>
                          <div className="m3-kpi-icon" style={{ background: card.bg, color: card.color }}>
                            <IconComp size={22} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: FRAMES */}
            {activeTab === 'frames' && (
              <div className="glass-card" style={{ padding: '1.75rem', borderRadius: '18px' }}>
                {loadingFrames ? (
                  <p style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-secondary)' }}>Đang tải khung hình...</p>
                ) : frames.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '64px', height: '64px', borderRadius: '50%', background: 'var(--bg-secondary)', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                      <ImageIcon size={32} />
                    </div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Chưa có khung hình nào</h3>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>Bạn chưa tạo sự kiện hoặc chiến dịch nào.</p>
                    <button onClick={() => navigate('/tao-khung')} className="btn btn-primary">
                      Tạo Khung Hình Đầu Tiên
                    </button>
                  </div>
                ) : (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
                      {frames.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((frame: any) => (
                        <div key={frame.id} style={{ display: 'flex', flexDirection: 'column', background: 'var(--bg-secondary)', borderRadius: '1rem', overflow: 'hidden', border: '1px solid var(--border)' }}>
                          <div style={{ width: '100%', aspectRatio: '1/1', background: '#f1f5f9', position: 'relative' }}>
                            <img src={getThumbnailUrl(frame.imageUrl)} alt={frame.title} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                            <div style={{ position: 'absolute', top: '0.75rem', right: '0.75rem', display: 'flex', gap: '0.5rem' }}>
                              <button
                                onClick={() => navigate('/tao-khung', { state: { frame } })}
                                style={{ background: 'rgba(255,255,255,0.9)', color: 'var(--primary)', border: 'none', borderRadius: '0.5rem', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}
                                title="Sửa khung hình"
                              >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                              </button>
                              <button
                                onClick={() => deleteFrame(frame.id)}
                                style={{ background: 'rgba(255,255,255,0.9)', color: '#ef4444', border: 'none', borderRadius: '0.5rem', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}
                                title="Xóa khung hình"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                          </div>

                          <div style={{ padding: '1.15rem', display: 'flex', flexDirection: 'column', flex: 1 }}>
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                              {frame.title}
                            </h3>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.825rem', marginBottom: '1.1rem' }}>
                              <span style={{ background: 'var(--bg-primary)', padding: '0.2rem 0.5rem', borderRadius: '0.25rem', border: '1px solid var(--border)' }}>/f/{frame.slug}</span>
                            </div>
                            <div style={{ marginTop: 'auto', display: 'flex', gap: '0.75rem' }}>
                              <Link
                                to={`/f/${frame.slug}`}
                                className="btn btn-primary"
                                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.6rem', borderRadius: '0.5rem', fontSize: '0.85rem', textDecoration: 'none' }}
                              >
                                <ExternalLink size={15} /> Mở trang sự kiện
                              </Link>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {Math.ceil(frames.length / itemsPerPage) > 1 && (
                      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', marginTop: '2rem' }}>
                        <button
                          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                          disabled={currentPage === 1}
                          className="btn btn-outline btn-xs"
                        >
                          Trang trước
                        </button>
                        <span style={{ margin: '0 0.5rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                          Trang {currentPage} / {Math.ceil(frames.length / itemsPerPage)}
                        </span>
                        <button
                          onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(frames.length / itemsPerPage)))}
                          disabled={currentPage === Math.ceil(frames.length / itemsPerPage)}
                          className="btn btn-outline btn-xs"
                        >
                          Trang sau
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* TABS: MY APPS (quizzes, syllabuses, attendance, leaderboards, battles, pdfchats) */}
            {MY_APP_KEYS.includes(activeTab as MyAppKey) && (() => {
              const appKey = activeTab as MyAppKey;
              const meta = MY_APP_META[appKey];
              return (
                <div className="glass-card" style={{ padding: '1.5rem 1.75rem', borderRadius: '18px' }}>
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                      {meta.title} ({filteredAppRecords.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => fetchMyAppRecords(appKey)}
                      className="btn"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: 'var(--bg-primary)', border: '1px solid var(--border)', color: 'var(--text-primary)', padding: '0.45rem 0.9rem', borderRadius: '0.5rem', fontSize: '0.85rem' }}
                    >
                      <RefreshCw size={14} /> Tải lại
                    </button>
                  </div>

                  <div className="flex flex-col md:flex-row gap-3 mb-6">
                    <input
                      type="text"
                      placeholder="Tìm kiếm theo tên, mã PIN, môn học..."
                      value={appSearchQuery}
                      onChange={e => { setAppSearchQuery(e.target.value); setAppPage(1); }}
                      className="input flex-1 min-w-[240px]"
                    />
                  </div>

                  {loadingAppRecords ? (
                    <p style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-secondary)' }}>Đang tải dữ liệu của bạn...</p>
                  ) : filteredAppRecords.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-secondary)', border: '1px dashed var(--border)', borderRadius: '12px' }}>
                      <p style={{ marginBottom: '1rem' }}>Bạn chưa có dữ liệu nào trong mục này.</p>
                      <Link to={meta.appRoute} className="btn btn-primary" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                        <ExternalLink size={15} /> {meta.appLabel}
                      </Link>
                    </div>
                  ) : (
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                            <th style={{ padding: '0.75rem' }}>Tên / Tiêu đề</th>
                            <th style={{ padding: '0.75rem' }}>Thông tin chi tiết</th>
                            {meta.hasToggleOpen && <th style={{ padding: '0.75rem' }}>Trạng thái</th>}
                            <th style={{ padding: '0.75rem' }}>Ngày tạo</th>
                            <th style={{ padding: '0.75rem', textAlign: 'right' }}>Thao tác</th>
                          </tr>
                        </thead>
                        <tbody>
                          {paginatedAppRecords.map((item: any) => {
                            const displayTitle = item.title || item.name || item.fileName || (item.alias ? `/${item.alias}` : item.id);
                            const targetUrl = getMyAppItemUrl(appKey, item);
                            const rowIsOpen = appKey === 'urls' ? item.is_active !== false : item.isOpen;
                            const rowDate = item.createdAt || item.created_at;
                            return (
                              <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                <td style={{ padding: '0.75rem', fontWeight: 600, color: 'var(--text-primary)', maxWidth: '300px' }}>
                                  <Link
                                    to={targetUrl}
                                    style={{
                                      display: 'block',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                      color: '#1a73e8',
                                      textDecoration: 'none'
                                    }}
                                    title={`Mở "${displayTitle}"`}
                                  >
                                    {displayTitle}
                                  </Link>
                                  {(item.code || item.pinCode) && (
                                    <span style={{ display: 'inline-block', marginTop: '0.2rem', fontSize: '0.72rem', fontFamily: 'monospace', padding: '0.1rem 0.45rem', borderRadius: '4px', background: 'rgba(26,115,232,0.1)', color: '#1a73e8', fontWeight: 700 }}>
                                      Mã: {item.code || item.pinCode}
                                    </span>
                                  )}
                                </td>

                                <td style={{ padding: '0.75rem', color: 'var(--text-secondary)', fontSize: '0.8125rem' }}>
                                  {appKey === 'quizzes' && (
                                    <span>{item.subject ? `${item.subject} • ` : ''}{item.questionCount} câu • <strong>{item.submissionCount}</strong> bài nộp</span>
                                  )}
                                  {appKey === 'syllabuses' && (
                                    <span>{item.schoolName || item.departmentName || 'Đề cương'} • <strong>{item.chapterCount}</strong> chương</span>
                                  )}
                                  {appKey === 'attendance' && (
                                    <span>{item.className ? `Lớp ${item.className} • ` : ''}<strong>{item.recordCount}</strong> lượt điểm danh</span>
                                  )}
                                  {appKey === 'leaderboards' && (
                                    <span>{item.className ? `Lớp ${item.className} • ` : ''}<strong>{item.studentCount}</strong> học viên</span>
                                  )}
                                  {appKey === 'battles' && (
                                    <span>{item.status} • {item.questionCount} câu • <strong>{item.playerCount}</strong> người chơi</span>
                                  )}
                                  {appKey === 'pdfchats' && (
                                    <span>{item.pageCount} trang • {(Number(item.fileSize || 0) / 1024).toFixed(0)} KB • <strong>{item.messageCount}</strong> tin nhắn</span>
                                  )}
                                  {appKey === 'urls' && (
                                    <span>{item.original_url} • <strong>{item.clicks || 0}</strong> lượt click {item.expires_at ? `• Hết hạn: ${new Date(item.expires_at).toLocaleDateString('vi-VN')}` : ''}</span>
                                  )}
                                  {appKey === 'practices' && (
                                    <span>{item.className ? `Lớp ${item.className} • ` : ''}<strong>{item.submissionCount}</strong> bài đã nộp</span>
                                  )}
                                </td>

                                {meta.hasToggleOpen && (
                                  <td style={{ padding: '0.75rem' }}>
                                    <span style={{
                                      padding: '0.2rem 0.55rem',
                                      borderRadius: '999px',
                                      fontSize: '0.72rem',
                                      fontWeight: 700,
                                      background: rowIsOpen ? '#dcfce7' : '#fee2e2',
                                      color: rowIsOpen ? '#15803d' : '#b91c1c'
                                    }}>
                                      {rowIsOpen ? 'Đang mở' : 'Đã đóng'}
                                    </span>
                                  </td>
                                )}

                                <td style={{ padding: '0.75rem', color: 'var(--text-secondary)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                                  {rowDate ? new Date(rowDate).toLocaleDateString('vi-VN') : '--'}
                                </td>

                                <td style={{ padding: '0.75rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                  <div style={{ display: 'inline-flex', gap: '0.45rem', alignItems: 'center' }}>
                                    {appKey === 'urls' ? (
                                      <a
                                        href={targetUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{
                                          padding: '0.35rem 0.65rem',
                                          borderRadius: '0.4rem',
                                          background: '#e8f0fe',
                                          color: '#1967d2',
                                          textDecoration: 'none',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '0.25rem',
                                          fontSize: '0.75rem',
                                          fontWeight: 600
                                        }}
                                      >
                                        <ExternalLink size={13} /> Mở
                                      </a>
                                    ) : (
                                      <Link
                                        to={targetUrl}
                                        style={{
                                          padding: '0.35rem 0.65rem',
                                          borderRadius: '0.4rem',
                                          background: '#e8f0fe',
                                          color: '#1967d2',
                                          textDecoration: 'none',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '0.25rem',
                                          fontSize: '0.75rem',
                                          fontWeight: 600
                                        }}
                                        title="Mở đúng nội dung này"
                                      >
                                        <ExternalLink size={13} /> Mở
                                      </Link>
                                    )}
                                    {meta.hasToggleOpen && (
                                      <button
                                        type="button"
                                        onClick={() => handleToggleAppOpen(appKey, item)}
                                        style={{
                                          padding: '0.35rem 0.6rem',
                                          borderRadius: '0.4rem',
                                          border: '1px solid var(--border)',
                                          background: 'var(--bg-primary)',
                                          color: 'var(--text-primary)',
                                          cursor: 'pointer',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '0.25rem',
                                          fontSize: '0.75rem'
                                        }}
                                      >
                                        {rowIsOpen ? <Lock size={13} /> : <Unlock size={13} />}
                                        {rowIsOpen ? 'Đóng' : 'Mở'}
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteAppRecord(appKey, item.id, displayTitle)}
                                      style={{
                                        padding: '0.35rem 0.6rem',
                                        borderRadius: '0.4rem',
                                        background: '#fee2e2',
                                        color: '#dc2626',
                                        border: 'none',
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center'
                                      }}
                                      title="Xóa bản ghi"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>

                      {totalAppPages > 1 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                          <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
                            Trang {appPage} / {totalAppPages} (Tổng {filteredAppRecords.length} bản ghi)
                          </span>
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            <button
                              type="button"
                              disabled={appPage === 1}
                              onClick={() => setAppPage(p => Math.max(1, p - 1))}
                              className="btn btn-outline btn-xs"
                            >
                              <ChevronLeft size={14} /> Trước
                            </button>
                            <button
                              type="button"
                              disabled={appPage === totalAppPages}
                              onClick={() => setAppPage(p => Math.min(totalAppPages, p + 1))}
                              className="btn btn-outline btn-xs"
                            >
                              Sau <ChevronRight size={14} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      <SubscriptionModal
        isOpen={isSubModalOpen}
        onClose={() => setIsSubModalOpen(false)}
      />
    </div>
  );
}
