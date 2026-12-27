import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { useNotification } from '../contexts/NotificationContext';
import {
  Eye, Edit, Trash2, ExternalLink, UserCheck, UserX, ShieldCheck, ShieldAlert,
  Crown, CheckCircle, XCircle, Clock, Check, X, Banknote, ChevronLeft, ChevronRight,
  LayoutDashboard, Users, CreditCard, Image, FileQuestion, BookOpen, QrCode, Trophy, FolderUp,
  Swords, MessageSquareText, MessagesSquare, Link2, Settings, Menu, PanelLeftClose,
  PanelLeftOpen, RefreshCw, Lock, Unlock
} from "lucide-react";
import './Admin.css';

const USER_APP_KEYS = ['quizzes', 'syllabuses', 'attendance', 'practices', 'leaderboards', 'battles', 'pdfchats', 'qarooms'] as const;
type UserAppKey = typeof USER_APP_KEYS[number];

const USER_APP_META: Record<UserAppKey, {
  title: string;
  subtitle: string;
  appRoute: string;
  appLabel: string;
  hasUserOwner: boolean;
  hasToggleOpen: boolean;
}> = {
  quizzes: {
    title: 'Đề Thi Trắc Nghiệm',
    subtitle: 'Quản lý toàn bộ gói đề thi và bài nộp do người dùng tạo',
    appRoute: '/quan-ly-thi-trac-nghiem',
    appLabel: 'Mở Quản lý Đề thi',
    hasUserOwner: true,
    hasToggleOpen: true,
  },
  syllabuses: {
    title: 'Đề Cương & Soạn Đề AI',
    subtitle: 'Quản lý danh mục đề cương học phần đã lưu của từng giảng viên',
    appRoute: '/soan-de-thi-ai',
    appLabel: 'Mở Soạn đề AI',
    hasUserOwner: true,
    hasToggleOpen: false,
  },
  attendance: {
    title: 'Điểm Danh QR Động',
    subtitle: 'Quản lý các buổi điểm danh QR và lượt check-in của sinh viên',
    appRoute: '/quan-ly-diem-danh',
    appLabel: 'Mở Điểm danh QR',
    hasUserOwner: true,
    hasToggleOpen: true,
  },
  leaderboards: {
    title: 'Bảng Vinh Danh & Tích Điểm',
    subtitle: 'Quản lý các lớp học, nhóm thi đua và bảng điểm học viên',
    appRoute: '/bang-vinh-danh',
    appLabel: 'Mở Bảng vinh danh',
    hasUserOwner: true,
    hasToggleOpen: false,
  },
  battles: {
    title: 'Đấu Trường Live (Quiz Battle)',
    subtitle: 'Quản lý các phòng thi đấu trực tiếp và người tham gia',
    appRoute: '/dau-truong-live',
    appLabel: 'Mở Đấu trường Live',
    hasUserOwner: true,
    hasToggleOpen: false,
  },
  pdfchats: {
    title: 'Hỏi Đáp Tài Liệu PDF AI',
    subtitle: 'Quản lý các phiên phân tích và hỏi đáp tài liệu PDF của người dùng',
    appRoute: '/hoi-dap-pdf-ai',
    appLabel: 'Mở Hỏi đáp PDF AI',
    hasUserOwner: true,
    hasToggleOpen: false,
  },
  qarooms: {
    title: 'Bức Tường Câu Hỏi (Q&A)',
    subtitle: 'Quản lý các phòng thảo luận ẩn danh và câu hỏi của sinh viên',
    appRoute: '/buc-tuong-cau-hoi',
    appLabel: 'Mở Bức tường Q&A',
    hasUserOwner: false,
    hasToggleOpen: true,
  },
  practices: {
    title: 'Quản Lý Nộp Bài',
    subtitle: 'Quản lý các đợt nhận nội dung và tệp đã gửi lên Google Drive',
    appRoute: '/nop-bai-thuc-hanh',
    appLabel: 'Mở Nộp Bài',
    hasUserOwner: true,
    hasToggleOpen: true,
  }
};

export default function Admin() {
  const { user, token } = useAuth();
  const { showToast, showConfirm } = useNotification();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [overviewStats, setOverviewStats] = useState<any>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  // States cho Quản lý Ứng dụng người dùng
  const [appRecords, setAppRecords] = useState<any[]>([]);
  const [loadingAppRecords, setLoadingAppRecords] = useState(false);
  const [appSearchQuery, setAppSearchQuery] = useState('');
  const [appUserFilter, setAppUserFilter] = useState('all');
  const [appPage, setAppPage] = useState(1);
  
  // States cho Link Rút gọn
  const [urls, setUrls] = useState<any[]>([]);
  const [loadingUrls, setLoadingUrls] = useState(false);
  const [urlsPage, setUrlsPage] = useState(1);
  const [editingUrl, setEditingUrl] = useState<any>(null);
  const [urlSearchQuery, setUrlSearchQuery] = useState('');
  const [urlUserFilter, setUrlUserFilter] = useState('all');
  const [visibleUrlPasswords, setVisibleUrlPasswords] = useState<Record<number, boolean>>({});
  
  // States cho Khung hình
  const [frames, setFrames] = useState<any[]>([]);
  const [loadingFrames, setLoadingFrames] = useState(false);
  const [framesPage, setFramesPage] = useState(1);
  const [editingFrame, setEditingFrame] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [timeFilter, setTimeFilter] = useState('all');

  // States cho Người dùng
  const [users, setUsers] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usersPage, setUsersPage] = useState(1);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userTimeFilter, setUserTimeFilter] = useState('all');
  const [userStatusTab, setUserStatusTab] = useState<'active' | 'disabled'>('active');

  // States cho Gia Hạn & Chuyển Khoản
  const [orders, setOrders] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [ordersPage, setOrdersPage] = useState(1);
  const [ordersPerPage, setOrdersPerPage] = useState<number>(10);
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');

  // Quick Extend Modal for User
  const [quickExtendUser, setQuickExtendUser] = useState<any>(null);
  const [extendDaysInput, setExtendDaysInput] = useState<number>(30);

  // States cho Cấu hình
  const [settings, setSettings] = useState({
    smtpHost: '', smtpPort: '', smtpUser: '', smtpPass: '', adminNotificationEmail: '',
    googleClientId: '', googleClientSecret: '',
    googleDriveFolderId: '', googleDriveServiceJson: '',
    geminiApiKey: '', geminiCustomModel: 'auto',
    bankId: 'MB', bankAccountNo: '', bankAccountName: '',
    price_90d: '99000', price_180d: '180000', price_365d: '299000', price_lifetime: '699000'
  });
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [testingDrive, setTestingDrive] = useState(false);
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [testingGemini, setTestingGemini] = useState(false);
  const [activeSettingsTab, setActiveSettingsTab] = useState('google');

  // Trạng thái sao lưu Google Drive
  const [backupSchedule, setBackupSchedule] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('daily');
  const [backupKeepCount, setBackupKeepCount] = useState<number>(10);
  const [driveBackups, setDriveBackups] = useState<any[]>([]);
  const [lastBackupInfo, setLastBackupInfo] = useState<any>(null);
  const [loadingDriveBackups, setLoadingDriveBackups] = useState(false);
  const [performingBackup, setPerformingBackup] = useState(false);
  const [restoringBackupId, setRestoringBackupId] = useState<string | null>(null);
  const [updatingSchedule, setUpdatingSchedule] = useState(false);

  const itemsPerPage = 10;

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') {
      navigate('/login');
      return;
    }

    if (!overviewStats) fetchOverview();

    if (activeTab === 'overview') fetchOverview();
    if (activeTab === 'frames') fetchFrames();
    if (activeTab === 'users') fetchUsers();
    if (activeTab === 'orders') fetchOrders();
    if (activeTab === 'settings') {
      fetchSettings();
      fetchDriveBackups();
    }
    if (activeTab === 'urls') {
      if (users.length === 0) fetchUsers();
      fetchUrls();
    }

    if (USER_APP_KEYS.includes(activeTab as UserAppKey)) {
      if (users.length === 0) fetchUsers();
      setAppSearchQuery('');
      setAppUserFilter('all');
      setAppPage(1);
      fetchUserAppRecords(activeTab as UserAppKey);
    }
  }, [activeTab]);

  const fetchOverview = async () => {
    setLoadingOverview(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) setOverviewStats(await res.json());
    } catch (e) {
      console.error('Lỗi tải thống kê tổng quan:', e);
    } finally {
      setLoadingOverview(false);
    }
  };

  const fetchUserAppRecords = async (appKey: UserAppKey, userIdFilter?: string) => {
    setLoadingAppRecords(true);
    try {
      const qs = new URLSearchParams({ app: appKey });
      if (userIdFilter && userIdFilter !== 'all') qs.set('userId', userIdFilter);
      const res = await fetch(`/api/admin/user-apps?${qs.toString()}`, {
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

  const handleToggleAppOpen = async (appKey: UserAppKey, item: any) => {
    try {
      const res = await fetch('/api/admin/user-apps', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ app: appKey, id: item.id, isOpen: !item.isOpen })
      });
      if (res.ok) {
        showToast(`Đã ${!item.isOpen ? 'mở khóa' : 'tạm đóng'} thành công`, 'success');
        setAppRecords(prev => prev.map(r => r.id === item.id ? { ...r, isOpen: !item.isOpen } : r));
      } else {
        showToast('Không thể cập nhật trạng thái', 'error');
      }
    } catch {
      showToast('Lỗi kết nối máy chủ', 'error');
    }
  };

  const handleDeleteAppRecord = (appKey: UserAppKey, id: string, label: string) => {
    showConfirm(`Bạn có chắc chắn muốn xóa vĩnh viễn "${label}"? Dữ liệu liên quan sẽ không thể khôi phục.`, async () => {
      try {
        const res = await fetch(`/api/admin/user-apps?app=${appKey}&id=${encodeURIComponent(id)}`, {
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

  const fetchOrders = async () => {
    setLoadingOrders(true);
    try {
      const res = await fetch('/api/admin/subscription-orders', { 
        headers: { 'Authorization': `Bearer ${token}` } 
      });
      if (res.ok) setOrders(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingOrders(false);
    }
  };

  const handleUpdateOrderStatus = (orderId: string, status: 'APPROVED' | 'REJECTED', note?: string) => {
    const actionLabel = status === 'APPROVED' ? 'Phê duyệt & Kích hoạt gói' : 'Từ chối đơn';
    showConfirm(`Bạn có chắc chắn muốn ${actionLabel} cho yêu cầu này?`, async () => {
      try {
        const res = await fetch('/api/admin/subscription-orders', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ id: orderId, status, note })
        });
        const data = await res.json();
        if (res.ok) {
          showToast(data.message || 'Cập nhật trạng thái thành công', 'success');
          fetchOrders();
          fetchUsers();
        } else {
          showToast(data.message || 'Thao tác thất bại', 'error');
        }
      } catch (err: any) {
        showToast('Lỗi kết nối máy chủ', 'error');
      }
    });
  };

  const handleDeleteOrder = (orderId: string) => {
    showConfirm('Bạn có chắc muốn xóa lịch sử đơn gia hạn này?', async () => {
      try {
        const res = await fetch(`/api/admin/subscription-orders?id=${orderId}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          showToast('Đã xóa đơn gia hạn', 'success');
          fetchOrders();
        } else {
          showToast('Xóa đơn thất bại', 'error');
        }
      } catch (e) {
        showToast('Lỗi khi xóa đơn', 'error');
      }
    });
  };

  const handleQuickExtend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickExtendUser || !extendDaysInput) return;
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          id: quickExtendUser.id,
          extendDays: Number(extendDaysInput)
        })
      });
      if (res.ok) {
        showToast(`Đã cộng thêm ${extendDaysInput} ngày thành công cho ${quickExtendUser.email}!`, 'success');
        setQuickExtendUser(null);
        fetchUsers();
      } else {
        const d = await res.json();
        showToast(d.message || 'Gia hạn thất bại', 'error');
      }
    } catch (err) {
      showToast('Lỗi khi gia hạn cho người dùng', 'error');
    }
  };

  const fetchUrls = async () => {
    setLoadingUrls(true);
    try {
      const res = await fetch('/api/admin/urls', { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) setUrls(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingUrls(false);
    }
  };

  const deleteUrl = (id: number) => {
    showConfirm('Bạn có chắc chắn muốn xóa link này?', async () => {
      try {
        const res = await fetch(`/api/admin/urls?id=${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          fetchUrls();
          showToast('Xóa link thành công', 'success');
        } else {
          showToast('Xóa link thất bại', 'error');
        }
      } catch (e) {
        showToast('Lỗi khi xóa link', 'error');
      }
    });
  };

  const saveUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/urls', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(editingUrl)
      });
      if (res.ok) {
        setEditingUrl(null);
        fetchUrls();
        showToast('Lưu link thành công', 'success');
      } else {
        const d = await res.json();
        showToast(d.message || 'Lỗi khi lưu link', 'error');
      }
    } catch (e) {
      showToast('Lỗi hệ thống', 'error');
    }
  };

  const toggleUrlActive = async (u: any) => {
    const nextActive = u.is_active === false;
    try {
      const res = await fetch('/api/admin/urls', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ id: u.id, is_active: nextActive })
      });
      if (res.ok) {
        setUrls(prev => prev.map(item => item.id === u.id ? { ...item, is_active: nextActive } : item));
        showToast(nextActive ? `Đã kích hoạt link /${u.alias}` : `Đã ngưng kích hoạt link /${u.alias}`, 'success');
      } else {
        showToast('Không thể cập nhật trạng thái link', 'error');
      }
    } catch {
      showToast('Lỗi kết nối máy chủ', 'error');
    }
  };

  const clearUrlPassword = (u: any) => {
    showConfirm(`Xóa mật khẩu bảo vệ của link /${u.alias}? Link sẽ chuyển thành truy cập công khai.`, async () => {
      try {
        const res = await fetch('/api/admin/urls', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ id: u.id, password: null })
        });
        if (res.ok) {
          setUrls(prev => prev.map(item => item.id === u.id ? { ...item, password: null } : item));
          showToast(`Đã xóa mật khẩu của link /${u.alias}`, 'success');
        } else {
          showToast('Xóa mật khẩu thất bại', 'error');
        }
      } catch {
        showToast('Lỗi kết nối máy chủ', 'error');
      }
    });
  };

  const fetchFrames = async () => {
    setLoadingFrames(true);
    try {
      const res = await fetch('/api/admin/frames', { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) setFrames(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingFrames(false);
    }
  };

  const deleteFrame = (id: string) => {
    showConfirm('Bạn có chắc chắn muốn xóa khung hình này?', async () => {
      try {
        const res = await fetch(`/api/admin/frames?id=${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          fetchFrames();
          showToast('Xóa khung hình thành công', 'success');
        } else {
          showToast('Xóa khung hình thất bại', 'error');
        }
      } catch (e) {
        console.error(e);
        showToast('Lỗi khi xóa khung hình', 'error');
      }
    });
  };

  const saveFrame = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/frames', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(editingFrame)
      });
      if (res.ok) {
        setEditingFrame(null);
        fetchFrames();
        showToast('Lưu khung hình thành công', 'success');
      } else {
        const d = await res.json();
        showToast(d.message || 'Lỗi khi lưu khung hình', 'error');
      }
    } catch (e) { console.error(e); }
  };

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await fetch('/api/admin/users', { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) setUsers(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingUsers(false);
    }
  };

  const deleteUser = (id: string) => {
    showConfirm('Bạn có chắc chắn muốn xóa tài khoản này?', async () => {
      try {
        const res = await fetch(`/api/admin/users?id=${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          fetchUsers();
          showToast('Xóa tài khoản thành công', 'success');
        } else {
          showToast('Xóa tài khoản thất bại', 'error');
        }
      } catch (e) {
        console.error(e);
        showToast('Lỗi khi xóa tài khoản', 'error');
      }
    });
  };

  const toggleUserStatus = (targetUser: any) => {
    const isCurrentlyDisabled = targetUser.role === 'DISABLED';
    const newRole = isCurrentlyDisabled ? 'USER' : 'DISABLED';
    const actionLabel = isCurrentlyDisabled ? 'Kích hoạt' : 'Vô hiệu hóa';

    showConfirm(`Bạn có chắc chắn muốn ${actionLabel} tài khoản "${targetUser.email}"?`, async () => {
      try {
        const res = await fetch('/api/admin/users', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({
            id: targetUser.id,
            email: targetUser.email,
            name: targetUser.name,
            role: newRole
          })
        });

        if (res.ok) {
          fetchUsers();
          showToast(`Đã ${actionLabel.toLowerCase()} tài khoản thành công!`, 'success');
        } else {
          const d = await res.json();
          showToast(d.message || `Lỗi khi ${actionLabel.toLowerCase()} tài khoản`, 'error');
        }
      } catch (e) {
        console.error(e);
        showToast(`Lỗi khi ${actionLabel.toLowerCase()} tài khoản`, 'error');
      }
    });
  };

  const saveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const isNew = !editingUser.id;
      const res = await fetch('/api/admin/users', {
        method: isNew ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(editingUser)
      });
      if (res.ok) {
        setEditingUser(null);
        fetchUsers();
        showToast('Lưu người dùng thành công', 'success');
      } else {
        const d = await res.json();
        showToast(d.message || 'Lỗi khi lưu người dùng', 'error');
      }
    } catch (e) { console.error(e); }
  };

  const fetchSettings = async () => {
    setLoadingSettings(true);
    try {
      const res = await fetch('/api/admin/settings', { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        const newSettings = { ...settings };
        data.forEach((s: any) => {
          if (newSettings.hasOwnProperty(s.key)) {
            (newSettings as any)[s.key] = s.value;
          }
        });
        setSettings(newSettings);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingSettings(false);
    }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const settingsArray = Object.keys(settings).map(key => ({
        key,
        value: (settings as any)[key]
      }));

      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ settings: settingsArray })
      });
      
      if (res.ok) {
        showToast('Lưu cấu hình thành công!', 'success');
      } else {
        showToast('Lưu thất bại!', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Lưu thất bại!', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleTestDrive = async () => {
    setTestingDrive(true);
    try {
      const res = await fetch('/api/admin/test-drive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ 
          googleDriveFolderId: settings.googleDriveFolderId, 
          googleDriveServiceJson: settings.googleDriveServiceJson 
        })
      });
      const data = await res.json();
      if (res.ok) showToast(`Thành công: ${data.message}\nThư mục: ${data.folderName}`, 'success');
      else showToast(`Lỗi: ${data.message}\n${data.error || ''}`, 'error');
    } catch (err) {
      showToast('Lỗi kết nối API', 'error');
    } finally {
      setTestingDrive(false);
    }
  };

  const fetchDriveBackups = async () => {
    setLoadingDriveBackups(true);
    try {
      const res = await fetch('/api/admin/backup-drive', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setDriveBackups(data.files || []);
        if (data.lastInfo) setLastBackupInfo(data.lastInfo);
        if (data.schedule) setBackupSchedule(data.schedule);
      }
    } catch (e) {
      console.error('Lỗi tải danh sách backup:', e);
    } finally {
      setLoadingDriveBackups(false);
    }
  };

  const handleRunDriveBackup = async () => {
    if (!settings.googleDriveFolderId || !settings.googleDriveServiceJson) {
      showToast('Vui lòng điền và lưu Folder ID & Service Account JSON trước khi sao lưu!', 'error');
      return;
    }
    setPerformingBackup(true);
    try {
      const res = await fetch('/api/admin/backup-drive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          includeDb: true,
          includeSource: true,
          frequencyTag: backupSchedule,
          keepCount: backupKeepCount
        })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`✅ ${data.message}\nDB: ${data.result?.dbFileName}\nMã nguồn: ${data.result?.srcFileName}`, 'success');
        fetchDriveBackups();
      } else {
        showToast(`❌ ${data.message}`, 'error');
      }
    } catch (err: any) {
      showToast('Lỗi khi thực hiện sao lưu: ' + err.message, 'error');
    } finally {
      setPerformingBackup(false);
    }
  };

  const handleSaveBackupSchedule = async () => {
    setUpdatingSchedule(true);
    try {
      const res = await fetch('/api/admin/backup-drive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ schedule: backupSchedule })
      });
      const data = await res.json();
      if (res.ok) {
        showToast('✅ Đã lưu cấu hình lịch trình sao lưu tự động!', 'success');
      } else {
        showToast(`❌ ${data.message}`, 'error');
      }
    } catch (err: any) {
      showToast('Lỗi lưu lịch trình: ' + err.message, 'error');
    } finally {
      setUpdatingSchedule(false);
    }
  };

  const handleRestoreFromDrive = async (file: any) => {
    if (!file.name.startsWith('db_')) {
      alert('Chức năng khôi phục tự động áp dụng cho bản sao lưu Cơ sở dữ liệu (.sql.gz). Đối với mã nguồn (.tar.gz), anh/chị có thể tải file từ Drive về để đối soát.');
      return;
    }

    const confirmMsg = `CẢNH BÁO: Bạn có chắc chắn muốn khôi phục CSDL từ bản sao lưu:\n"${file.name}"?\nToàn bộ dữ liệu hiện tại sẽ được thay thế bằng dữ liệu từ bản sao lưu này.`;
    if (!window.confirm(confirmMsg)) return;

    setRestoringBackupId(file.id);
    try {
      const res = await fetch('/api/admin/backup-drive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ restoreFileId: file.id })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`🎉 ${data.message}`, 'success');
      } else {
        showToast(`❌ ${data.message}`, 'error');
      }
    } catch (err: any) {
      showToast('Lỗi khi khôi phục: ' + err.message, 'error');
    } finally {
      setRestoringBackupId(null);
    }
  };

  const handleTestSmtp = async () => {
    setTestingSmtp(true);
    try {
      const res = await fetch('/api/admin/test-smtp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ 
          smtpHost: settings.smtpHost, 
          smtpPort: settings.smtpPort,
          smtpUser: settings.smtpUser,
          smtpPass: settings.smtpPass
        })
      });
      const data = await res.json();
      if (res.ok) showToast(`Thành công: ${data.message}`, 'success');
      else showToast(`Lỗi: ${data.message}\n${data.error || ''}`, 'error');
    } catch (err) {
      showToast('Lỗi kết nối API', 'error');
    } finally {
      setTestingSmtp(false);
    }
  };

  const handleTestGemini = async () => {
    setTestingGemini(true);
    try {
      const res = await fetch('/api/quiz-api?action=test-gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: settings.geminiApiKey })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`Kết nối Gemini thành công! (Model: ${data.model})`, 'success');
      } else {
        showToast(data.error || 'Kiểm tra kết nối thất bại!', 'error');
      }
    } catch {
      showToast('Lỗi khi kiểm tra kết nối Gemini', 'error');
    } finally {
      setTestingGemini(false);
    }
  };

  const handleSettingChange = (key: string, value: string) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  // Pagination & Filtering Logic
  const filteredFrames = frames.filter((frame: any) => {
    // 1. Search Query
    const query = searchQuery.toLowerCase();
    const matchSearch = !query || 
      frame.title?.toLowerCase().includes(query) || 
      frame.slug?.toLowerCase().includes(query) || 
      frame.user?.name?.toLowerCase().includes(query) || 
      frame.user?.email?.toLowerCase().includes(query);

    // 2. Time Filter
    let matchTime = true;
    if (timeFilter !== 'all' && frame.createdAt) {
      const createdDate = new Date(frame.createdAt);
      const now = new Date();
      if (timeFilter === 'today') {
        matchTime = createdDate.toDateString() === now.toDateString();
      } else if (timeFilter === 'week') {
        const diffTime = Math.abs(now.getTime() - createdDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        matchTime = diffDays <= 7;
      } else if (timeFilter === 'month') {
        matchTime = createdDate.getMonth() === now.getMonth() && createdDate.getFullYear() === now.getFullYear();
      }
    }
    return matchSearch && matchTime;
  });

  const paginatedFrames = filteredFrames.slice((framesPage - 1) * itemsPerPage, framesPage * itemsPerPage);
  const totalFramePages = Math.ceil(filteredFrames.length / itemsPerPage);

  const filteredUsers = users.filter((u: any) => {
    // Status tabs
    const matchStatusTab = userStatusTab === 'disabled'
      ? u.role === 'DISABLED'
      : u.role !== 'DISABLED';

    // Search
    const query = userSearchQuery.toLowerCase();
    const matchSearch = !query || 
      u.email?.toLowerCase().includes(query) || 
      u.name?.toLowerCase().includes(query);

    // Role Filter
    const matchRole = userRoleFilter === 'all' || u.role === userRoleFilter;

    // Time Filter
    let matchTime = true;
    if (userTimeFilter !== 'all' && u.createdAt) {
      const createdDate = new Date(u.createdAt);
      const now = new Date();
      if (userTimeFilter === 'today') {
        matchTime = createdDate.toDateString() === now.toDateString();
      } else if (userTimeFilter === 'week') {
        const diffTime = Math.abs(now.getTime() - createdDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        matchTime = diffDays <= 7;
      } else if (userTimeFilter === 'month') {
        matchTime = createdDate.getMonth() === now.getMonth() && createdDate.getFullYear() === now.getFullYear();
      }
    }
    
    return matchStatusTab && matchSearch && matchRole && matchTime;
  });

  const paginatedUsers = filteredUsers.slice((usersPage - 1) * itemsPerPage, usersPage * itemsPerPage);
  const totalUserPages = Math.ceil(filteredUsers.length / itemsPerPage);

  const filteredOrders = orders.filter((o: any) => {
    const q = orderSearchQuery.toLowerCase();
    const matchSearch = !q || 
      o.transferCode?.toLowerCase().includes(q) || 
      o.user?.email?.toLowerCase().includes(q) ||
      o.planTitle?.toLowerCase().includes(q);
    const matchStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
    return matchSearch && matchStatus;
  });

  const paginatedOrders = filteredOrders.slice((ordersPage - 1) * ordersPerPage, ordersPage * ordersPerPage);
  const totalOrderPages = Math.max(1, Math.ceil(filteredOrders.length / ordersPerPage));

  // Thống kê doanh thu & đơn hàng
  const approvedOrders = orders.filter((o: any) => o.status === 'APPROVED');
  const totalApprovedAmount = approvedOrders.reduce((sum: number, o: any) => sum + (Number(o.amount) || 0), 0);

  const pendingOrders = orders.filter((o: any) => o.status === 'PENDING');
  const totalPendingAmount = pendingOrders.reduce((sum: number, o: any) => sum + (Number(o.amount) || 0), 0);

  const validOrders = orders.filter((o: any) => o.status !== 'REJECTED');
  const totalSalesAmount = validOrders.reduce((sum: number, o: any) => sum + (Number(o.amount) || 0), 0);

  const filteredUrls = urls.filter((u: any) => {
    const matchUser = urlUserFilter === 'all' || (urlUserFilter === 'guest' ? !u.user_id : u.user_id === urlUserFilter);
    const query = urlSearchQuery.toLowerCase();
    const matchQuery = !query ||
      u.original_url?.toLowerCase().includes(query) ||
      u.alias?.toLowerCase().includes(query) ||
      u.ownerName?.toLowerCase().includes(query) ||
      u.ownerEmail?.toLowerCase().includes(query);
    return matchUser && matchQuery;
  });
  
  const paginatedUrls = filteredUrls.slice((urlsPage - 1) * itemsPerPage, urlsPage * itemsPerPage);
  const totalUrlPages = Math.ceil(filteredUrls.length / itemsPerPage);

  const filteredAppRecords = appRecords.filter((item: any) => {
    const matchUser = appUserFilter === 'all' || item.userId === appUserFilter;
    const q = appSearchQuery.trim().toLowerCase();
    if (!q) return matchUser;
    const haystack = [
      item.title, item.name, item.fileName, item.subject, item.className,
      item.schoolName, item.departmentName, item.teacherName,
      item.code, item.pinCode, item.ownerName, item.ownerEmail
    ].filter(Boolean).join(' ').toLowerCase();
    return matchUser && haystack.includes(q);
  });

  const paginatedAppRecords = filteredAppRecords.slice((appPage - 1) * itemsPerPage, appPage * itemsPerPage);
  const totalAppPages = Math.ceil(filteredAppRecords.length / itemsPerPage);

  const getAdminAppItemUrl = (appKey: UserAppKey, item: any) => {
    switch (appKey) {
      case 'quizzes': return `/quan-ly-thi-trac-nghiem?quizId=${encodeURIComponent(item.id)}`;
      case 'syllabuses': return `/soan-de-thi-ai?subjectId=${encodeURIComponent(item.id)}`;
      case 'attendance': return `/quan-ly-diem-danh?sessionId=${encodeURIComponent(item.id)}`;
      case 'leaderboards': return `/bang-vinh-danh?groupId=${encodeURIComponent(item.id)}`;
      case 'battles': return `/dau-truong-live/${encodeURIComponent(item.id)}`;
      case 'pdfchats': return `/hoi-dap-pdf-ai?sessionId=${encodeURIComponent(item.id)}`;
      case 'practices': return `/nop-bai-thuc-hanh?assignmentId=${encodeURIComponent(item.id)}`;
      case 'qarooms': return `/buc-tuong-cau-hoi?room=${encodeURIComponent(item.code || '')}&role=teacher`;
    }
  };

  const selectMenuTab = (tabId: string) => {
    setActiveTab(tabId);
    setMobileDrawerOpen(false);
  };

  const ADMIN_MENU_GROUPS = [
    {
      groupTitle: 'Hệ thống & Tài khoản',
      items: [
        { id: 'overview', label: 'Tổng Quan Hệ Thống', icon: LayoutDashboard, badge: null },
        { id: 'users', label: 'Quản Lý Tài Khoản', icon: Users, badge: overviewStats?.usersCount ?? null },
        { id: 'orders', label: 'Gia Hạn & Chuyển Khoản', icon: CreditCard, badge: overviewStats?.ordersPendingCount || null, alert: (overviewStats?.ordersPendingCount || 0) > 0 },
      ]
    },
    {
      groupTitle: 'Ứng dụng lưu dữ liệu',
      items: [
        { id: 'frames', label: 'Khung Hình & Ghép Ảnh', icon: Image, badge: overviewStats?.framesCount ?? null },
        { id: 'quizzes', label: 'Thi Trắc Nghiệm', icon: FileQuestion, badge: overviewStats?.quizzesCount ?? null },
        { id: 'syllabuses', label: 'Đề Cương & Soạn Đề AI', icon: BookOpen, badge: overviewStats?.syllabusesCount ?? null },
        { id: 'attendance', label: 'Điểm Danh QR Động', icon: QrCode, badge: overviewStats?.attendanceCount ?? null },
        { id: 'practices', label: 'Nộp Bài', icon: FolderUp, badge: overviewStats?.practicesCount ?? null },
        { id: 'leaderboards', label: 'Bảng Vinh Danh', icon: Trophy, badge: overviewStats?.leaderboardsCount ?? null },
        { id: 'battles', label: 'Đấu Trường Live', icon: Swords, badge: overviewStats?.battlesCount ?? null },
        { id: 'pdfchats', label: 'Hỏi Đáp PDF AI', icon: MessageSquareText, badge: overviewStats?.pdfChatsCount ?? null },
        { id: 'qarooms', label: 'Bức Tường Q&A', icon: MessagesSquare, badge: overviewStats?.qaRoomsCount ?? null },
        { id: 'urls', label: 'Link Rút Gọn (QR)', icon: Link2, badge: overviewStats?.urlsCount ?? null },
      ]
    },
    {
      groupTitle: 'Cấu hình & Sao lưu',
      items: [
        { id: 'settings', label: 'Cấu Hình Hệ Thống', icon: Settings, badge: null },
      ]
    }
  ];

  const currentMenuMeta = ADMIN_MENU_GROUPS.flatMap(g => g.items).find(i => i.id === activeTab);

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

  return (
    <div className="animate-fade-in" style={{ width: '100%' }}>
      
      {/* MODALS */}
      {editingFrame && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(4px)', zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="glass-card" style={{ padding: '2rem', width: '100%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto', background: 'var(--bg-primary)', position: 'relative' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>Sửa Khung Hình</h3>
              <button 
                type="button" 
                onClick={() => setEditingFrame(null)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={saveFrame} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>Tiêu đề</label>
                <input type="text" value={editingFrame.title} onChange={e => setEditingFrame({...editingFrame, title: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }} required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>Đường dẫn (Slug)</label>
                <input type="text" value={editingFrame.slug} onChange={e => setEditingFrame({...editingFrame, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')})} style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }} required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>Hình ảnh (URL hoặc Base64)</label>
                <textarea value={editingFrame.imageUrl} onChange={e => setEditingFrame({...editingFrame, imageUrl: e.target.value})} rows={3} style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }} required />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" onClick={() => setEditingFrame(null)} className="btn" style={{ background: 'transparent', color: 'var(--text-secondary)' }}>Hủy</button>
                <button type="submit" className="btn btn-primary">Lưu thay đổi</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingUser && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(4px)', zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="glass-card" style={{ padding: '1.75rem', width: '100%', maxWidth: '540px', maxHeight: '88vh', overflowY: 'auto', background: 'var(--bg-primary)', position: 'relative', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                {editingUser.id ? 'Cập Nhật Người Dùng' : 'Tạo Người Dùng Mới'}
              </h3>
              <button 
                type="button" 
                onClick={() => setEditingUser(null)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px', borderRadius: '6px' }}
                title="Đóng cửa sổ"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={saveUser} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>Email</label>
                <input type="email" value={editingUser.email || ''} onChange={e => setEditingUser({...editingUser, email: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }} required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>Tên</label>
                <input type="text" value={editingUser.name || ''} onChange={e => setEditingUser({...editingUser, name: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>Vai trò & Trạng thái</label>
                <select value={editingUser.role || 'USER'} onChange={e => setEditingUser({...editingUser, role: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>
                  <option value="USER">USER (Người dùng - Kích hoạt)</option>
                  <option value="ADMIN">ADMIN (Quản trị viên)</option>
                  <option value="DISABLED">DISABLED (Vô hiệu hóa tài khoản)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>Gói cước & Hạn sử dụng</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', background: 'var(--bg-secondary)', padding: '0.85rem', borderRadius: '0.5rem', border: '1px solid var(--border)' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    <input 
                      type="checkbox" 
                      checked={!!editingUser.isLifetime} 
                      onChange={e => {
                        const checked = e.target.checked;
                        setEditingUser({
                          ...editingUser, 
                          isLifetime: checked,
                          subscriptionExpiresAt: checked ? null : (editingUser.subscriptionExpiresAt || new Date(Date.now() + 30*24*60*60*1000).toISOString())
                        });
                      }}
                      style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                    />
                    <span>Kích hoạt Gói Vĩnh Viễn (Lifetime - Không giới hạn thời gian)</span>
                  </label>

                  {!editingUser.isLifetime && (
                    <div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                        Chọn ngày hết hạn sử dụng:
                      </div>
                      <input 
                        type="date" 
                        value={editingUser.subscriptionExpiresAt ? (typeof editingUser.subscriptionExpiresAt === 'string' ? editingUser.subscriptionExpiresAt.split('T')[0] : new Date(editingUser.subscriptionExpiresAt).toISOString().split('T')[0]) : ''} 
                        onChange={e => {
                          const dateVal = e.target.value;
                          setEditingUser({
                            ...editingUser,
                            subscriptionExpiresAt: dateVal ? new Date(`${dateVal}T23:59:59.999Z`).toISOString() : null
                          });
                        }} 
                        style={{ width: '100%', padding: '0.65rem', borderRadius: '0.375rem', border: '1px solid var(--border)', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.875rem' }} 
                      />
                      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                        <button 
                          type="button" 
                          className="btn btn-outline btn-xs"
                          onClick={() => {
                            const d = new Date();
                            d.setDate(d.getDate() + 30);
                            setEditingUser({ ...editingUser, isLifetime: false, subscriptionExpiresAt: d.toISOString() });
                          }}
                        >
                          +30 ngày
                        </button>
                        <button 
                          type="button" 
                          className="btn btn-outline btn-xs"
                          onClick={() => {
                            const d = new Date();
                            d.setDate(d.getDate() + 90);
                            setEditingUser({ ...editingUser, isLifetime: false, subscriptionExpiresAt: d.toISOString() });
                          }}
                        >
                          +90 ngày
                        </button>
                        <button 
                          type="button" 
                          className="btn btn-outline btn-xs"
                          onClick={() => {
                            const d = new Date();
                            d.setDate(d.getDate() + 180);
                            setEditingUser({ ...editingUser, isLifetime: false, subscriptionExpiresAt: d.toISOString() });
                          }}
                        >
                          +180 ngày
                        </button>
                        <button 
                          type="button" 
                          className="btn btn-outline btn-xs"
                          onClick={() => {
                            const d = new Date();
                            d.setDate(d.getDate() + 365);
                            setEditingUser({ ...editingUser, isLifetime: false, subscriptionExpiresAt: d.toISOString() });
                          }}
                        >
                          +365 ngày
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>Mật khẩu {editingUser.id ? '(Bỏ trống nếu không đổi)' : ''}</label>
                <input type="password" value={editingUser.password || ''} onChange={e => setEditingUser({...editingUser, password: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }} required={!editingUser.id} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" onClick={() => setEditingUser(null)} className="btn" style={{ background: 'transparent', color: 'var(--text-secondary)' }}>Hủy</button>
                <button type="submit" className="btn btn-primary">Lưu thông tin</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingUrl && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(4px)', zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="glass-card" style={{ padding: '2rem', width: '100%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto', background: 'var(--bg-primary)', position: 'relative' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>Sửa Link Rút Gọn</h3>
              <button 
                type="button" 
                onClick={() => setEditingUrl(null)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={saveUrl} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>Link nguồn (URL ban đầu)</label>
                <input type="text" value={editingUrl.original_url || ''} onChange={e => setEditingUrl({...editingUrl, original_url: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }} required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>Tên rút gọn (Alias)</label>
                <input type="text" value={editingUrl.alias || ''} onChange={e => setEditingUrl({...editingUrl, alias: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }} required />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>Ngày hết hiệu lực (Để trống = Vĩnh viễn)</label>
                  {editingUrl.expires_at && (
                    <button type="button" onClick={() => setEditingUrl({...editingUrl, expires_at: null})} style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600 }}>Xóa hạn</button>
                  )}
                </div>
                <input
                  type="date"
                  value={editingUrl.expires_at ? (typeof editingUrl.expires_at === 'string' ? editingUrl.expires_at.split('T')[0] : new Date(editingUrl.expires_at).toISOString().split('T')[0]) : ''}
                  onChange={e => setEditingUrl({...editingUrl, expires_at: e.target.value || null})}
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>Mật khẩu bảo vệ (Để trống = Công khai)</label>
                  {editingUrl.password && (
                    <button type="button" onClick={() => setEditingUrl({...editingUrl, password: ''})} style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600 }}>Xóa mật khẩu</button>
                  )}
                </div>
                <input
                  type="text"
                  value={editingUrl.password || ''}
                  onChange={e => setEditingUrl({...editingUrl, password: e.target.value})}
                  placeholder="Nhập mật khẩu hoặc để trống..."
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" onClick={() => setEditingUrl(null)} className="btn" style={{ background: 'transparent', color: 'var(--text-secondary)' }}>Hủy</button>
                <button type="submit" className="btn btn-primary">Lưu</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL GIA HẠN NHANH NGÀY SỬ DỤNG CHO NGƯỜI DÙNG */}
      {quickExtendUser && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(4px)', zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="glass-card" style={{ padding: '2rem', width: '100%', maxWidth: '460px', maxHeight: '90vh', overflowY: 'auto', background: 'var(--bg-primary)', position: 'relative' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary)' }}>
                <Crown size={22} />
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>Gia Hạn Ngày Sử Dụng</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setQuickExtendUser(null)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
              Tài khoản: <strong>{quickExtendUser.email}</strong>
            </p>

            <form onSubmit={handleQuickExtend} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                  Chọn số ngày cộng thêm:
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  {[30, 90, 180, 365].map(d => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setExtendDaysInput(d)}
                      style={{
                        padding: '0.5rem',
                        borderRadius: '0.4rem',
                        border: extendDaysInput === d ? '2px solid var(--primary)' : '1px solid var(--border)',
                        background: extendDaysInput === d ? 'rgba(37,99,235,0.1)' : 'var(--bg-secondary)',
                        color: extendDaysInput === d ? 'var(--primary)' : 'var(--text-primary)',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      +{d} ngày
                    </button>
                  ))}
                </div>
                <input 
                  type="number" 
                  min="1" 
                  value={extendDaysInput} 
                  onChange={e => setExtendDaysInput(parseInt(e.target.value, 10) || 1)}
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                  placeholder="Nhập số ngày cụ thể..."
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" onClick={() => setQuickExtendUser(null)} className="btn" style={{ background: 'transparent', color: 'var(--text-secondary)' }}>Hủy</button>
                <button type="submit" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Crown size={16} /> Kích hoạt ngay
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
                <ShieldCheck size={20} />
              </div>
              <div className="admin-brand-text">
                <span className="admin-brand-title">RCHG Admin</span>
                <span className="admin-brand-sub">Workspace Console</span>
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

          <nav className="admin-sidebar-scroll" aria-label="Menu quản trị">
            {ADMIN_MENU_GROUPS.map((group) => (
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
                        <span className={`admin-nav-badge ${(item as any).alert ? 'alert' : ''}`}>
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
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
                aria-label="Mở menu quản trị"
              >
                <Menu size={20} />
              </button>
              <div>
                <h1 className="admin-page-title">{currentMenuMeta?.label || 'Bảng Điều Khiển Quản Trị'}</h1>
                <p className="admin-page-subtitle">
                  {USER_APP_KEYS.includes(activeTab as UserAppKey)
                    ? USER_APP_META[activeTab as UserAppKey].subtitle
                    : 'Quản lý hệ thống RCHG Studio, người dùng và dữ liệu ứng dụng'}
                </p>
              </div>
            </div>

            {USER_APP_KEYS.includes(activeTab as UserAppKey) && (
              <Link
                to={USER_APP_META[activeTab as UserAppKey].appRoute}
                className="btn btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.5rem 1rem', fontSize: '0.85rem', textDecoration: 'none' }}
              >
                <ExternalLink size={15} /> {USER_APP_META[activeTab as UserAppKey].appLabel}
              </Link>
            )}
            {activeTab === 'frames' && (
              <Link
                to="/tao-khung"
                className="btn btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.5rem 1rem', fontSize: '0.85rem', textDecoration: 'none' }}
              >
                <ExternalLink size={15} /> Mở Tạo Khung Hình
              </Link>
            )}
            {activeTab === 'urls' && (
              <Link
                to="/qr-link"
                className="btn btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.5rem 1rem', fontSize: '0.85rem', textDecoration: 'none' }}
              >
                <ExternalLink size={15} /> Mở Rút Gọn Link & QR
              </Link>
            )}
          </div>

          <div className="admin-content-area">
            <div className="glass-card" style={{ padding: '1.5rem 1.75rem', borderRadius: '18px' }}>

          {/* TAB: OVERVIEW */}
          {activeTab === 'overview' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                    Trung tâm Dữ liệu & Ứng dụng Người dùng
                  </h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                    Nhấp vào từng thẻ để truy cập nhanh và quản lý dữ liệu theo từng người dùng.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={fetchOverview}
                  disabled={loadingOverview}
                  className="btn"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', background: 'var(--bg-primary)', border: '1px solid var(--border)', color: 'var(--text-primary)', padding: '0.5rem 1rem', borderRadius: '999px', fontSize: '0.85rem', fontWeight: 600 }}
                >
                  <RefreshCw size={15} className={loadingOverview ? 'animate-spin' : ''} /> Làm mới số liệu
                </button>
              </div>

              <div className="m3-kpi-grid">
                {[
                  { tab: 'users', label: 'Tài Khoản Người Dùng', value: overviewStats?.usersCount ?? 0, sub: 'Quản lý phân quyền & hạn dùng', icon: Users, bg: '#e8f0fe', color: '#1a73e8' },
                  { tab: 'orders', label: 'Đơn Chờ Duyệt', value: overviewStats?.ordersPendingCount ?? 0, sub: 'Gia hạn & chuyển khoản', icon: CreditCard, bg: '#fef3c7', color: '#d97706' },
                  { tab: 'frames', label: 'Khung Hình', value: overviewStats?.framesCount ?? 0, sub: 'Dữ liệu ghép khung ảnh', icon: Image, bg: '#fce7f3', color: '#db2777' },
                  { tab: 'quizzes', label: 'Đề Thi Trắc Nghiệm', value: overviewStats?.quizzesCount ?? 0, sub: `${overviewStats?.quizSubmissionsCount ?? 0} bài đã nộp`, icon: FileQuestion, bg: '#ede9fe', color: '#7c3aed' },
                  { tab: 'syllabuses', label: 'Đề Cương AI', value: overviewStats?.syllabusesCount ?? 0, sub: 'Môn học & ma trận đề thi', icon: BookOpen, bg: '#dcfce7', color: '#16a34a' },
                  { tab: 'attendance', label: 'Phiên Điểm Danh QR', value: overviewStats?.attendanceCount ?? 0, sub: `${overviewStats?.attendanceRecordsCount ?? 0} lượt check-in`, icon: QrCode, bg: '#e0f2fe', color: '#0284c7' },
                  { tab: 'practices', label: 'Nộp Bài', value: overviewStats?.practicesCount ?? 0, sub: `${overviewStats?.practiceSubmissionsCount ?? 0} lượt đã gửi`, icon: FolderUp, bg: '#dbeafe', color: '#2563eb' },
                  { tab: 'leaderboards', label: 'Bảng Vinh Danh', value: overviewStats?.leaderboardsCount ?? 0, sub: `${overviewStats?.studentsCount ?? 0} học viên tích điểm`, icon: Trophy, bg: '#ffedd5', color: '#ea580c' },
                  { tab: 'battles', label: 'Đấu Trường Live', value: overviewStats?.battlesCount ?? 0, sub: 'Phòng thi đấu trực tiếp', icon: Swords, bg: '#fee2e2', color: '#dc2626' },
                  { tab: 'pdfchats', label: 'Hỏi Đáp PDF AI', value: overviewStats?.pdfChatsCount ?? 0, sub: 'Phiên phân tích tài liệu', icon: MessageSquareText, bg: '#f3e8ff', color: '#9333ea' },
                  { tab: 'qarooms', label: 'Bức Tường Q&A', value: overviewStats?.qaRoomsCount ?? 0, sub: 'Phòng hỏi đáp ẩn danh', icon: MessagesSquare, bg: '#ccfbf1', color: '#0d9488' },
                  { tab: 'urls', label: 'Link Rút Gọn', value: overviewStats?.urlsCount ?? 0, sub: 'Liên kết & QR rút gọn', icon: Link2, bg: '#f1f5f9', color: '#475569' },
                ].map(card => {
                  const IconComp = card.icon;
                  return (
                    <div
                      key={card.tab}
                      className="m3-kpi-card"
                      onClick={() => selectMenuTab(card.tab)}
                    >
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
          )}

          {/* TABS: USER DATA APPS (quizzes, syllabuses, attendance, leaderboards, battles, pdfchats, qarooms) */}
          {USER_APP_KEYS.includes(activeTab as UserAppKey) && (() => {
            const appKey = activeTab as UserAppKey;
            const meta = USER_APP_META[appKey];
            return (
              <div>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                    {meta.title} ({filteredAppRecords.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => fetchUserAppRecords(appKey, appUserFilter)}
                    className="btn"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: 'var(--bg-primary)', border: '1px solid var(--border)', color: 'var(--text-primary)', padding: '0.5rem 1rem', borderRadius: '0.5rem', fontSize: '0.85rem' }}
                  >
                    <RefreshCw size={15} /> Tải lại
                  </button>
                </div>

                {/* Bộ lọc theo Người dùng & Từ khóa */}
                <div className="flex flex-col md:flex-row gap-3 mb-6">
                  <input
                    type="text"
                    placeholder="Tìm kiếm tên, mã PIN, môn học, email chủ sở hữu..."
                    value={appSearchQuery}
                    onChange={e => { setAppSearchQuery(e.target.value); setAppPage(1); }}
                    className="input flex-1 min-w-[240px]"
                  />
                  {meta.hasUserOwner && (
                    <select
                      value={appUserFilter}
                      onChange={e => {
                        const val = e.target.value;
                        setAppUserFilter(val);
                        setAppPage(1);
                        fetchUserAppRecords(appKey, val);
                      }}
                      className="input min-w-[240px]"
                    >
                      <option value="all">Tất cả người dùng ({users.length})</option>
                      {users.map((u: any) => (
                        <option key={u.id} value={u.id}>
                          {u.name ? `${u.name} (${u.email})` : u.email}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {loadingAppRecords ? (
                  <p style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-secondary)' }}>Đang tải dữ liệu...</p>
                ) : filteredAppRecords.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-secondary)', border: '1px dashed var(--border)', borderRadius: '12px' }}>
                    Không tìm thấy dữ liệu nào phù hợp.
                  </div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                          <th style={{ padding: '0.75rem' }}>Tên / Tiêu đề</th>
                          {meta.hasUserOwner && <th style={{ padding: '0.75rem' }}>Người tạo (User)</th>}
                          <th style={{ padding: '0.75rem' }}>Thông tin chi tiết</th>
                          {meta.hasToggleOpen && <th style={{ padding: '0.75rem' }}>Trạng thái</th>}
                          <th style={{ padding: '0.75rem' }}>Ngày tạo</th>
                          <th style={{ padding: '0.75rem', textAlign: 'right' }}>Thao tác</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedAppRecords.map((item: any) => {
                          const displayTitle = item.title || item.name || item.fileName || item.id;
                          const targetUrl = getAdminAppItemUrl(appKey, item);
                          return (
                            <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}>
                              <td style={{ padding: '0.75rem', fontWeight: 600, color: 'var(--text-primary)', maxWidth: '280px' }}>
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

                              {meta.hasUserOwner && (
                                <td style={{ padding: '0.75rem', color: 'var(--text-secondary)' }}>
                                  {item.ownerEmail ? (
                                    <div>
                                      <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.825rem' }}>{item.ownerName || 'Chưa đặt tên'}</div>
                                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.ownerEmail}</div>
                                    </div>
                                  ) : (
                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.userId || 'Khách / Ẩn danh'}</span>
                                  )}
                                </td>
                              )}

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
                                {appKey === 'qarooms' && (
                                  <span>{item.subject || ''} {item.teacherName ? `(${item.teacherName})` : ''} • <strong>{item.questionCount}</strong> câu hỏi</span>
                                )}
                                {appKey === 'practices' && (
                                  <span>{item.className ? `Đơn vị / Nhóm ${item.className} • ` : ''}<strong>{item.submissionCount}</strong> lượt đã gửi</span>
                                )}
                              </td>

                              {meta.hasToggleOpen && (
                                <td style={{ padding: '0.75rem' }}>
                                  <span style={{
                                    padding: '0.2rem 0.55rem',
                                    borderRadius: '999px',
                                    fontSize: '0.72rem',
                                    fontWeight: 700,
                                    background: item.isOpen ? '#dcfce7' : '#fee2e2',
                                    color: item.isOpen ? '#15803d' : '#b91c1c'
                                  }}>
                                    {item.isOpen ? 'Đang mở' : 'Đã đóng'}
                                  </span>
                                </td>
                              )}

                              <td style={{ padding: '0.75rem', color: 'var(--text-secondary)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                                {item.createdAt ? new Date(item.createdAt).toLocaleDateString('vi-VN') : '--'}
                              </td>

                              <td style={{ padding: '0.75rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                <div style={{ display: 'inline-flex', gap: '0.45rem', alignItems: 'center' }}>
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
                                      title={item.isOpen ? 'Tạm đóng' : 'Mở lại'}
                                    >
                                      {item.isOpen ? <Lock size={13} /> : <Unlock size={13} />}
                                      {item.isOpen ? 'Đóng' : 'Mở'}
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

          {/* TAB: FRAMES */}
          {activeTab === 'frames' && (
            <div>
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>Danh sách Khung Hình ({filteredFrames.length})</h2>
                <div style={{ display: 'flex', gap: '1rem', marginLeft: 'auto' }}>
                  <button onClick={fetchFrames} className="btn" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', color: 'var(--text-primary)', padding: '0.5rem 1rem', borderRadius: '0.5rem' }}>Tải lại</button>
                </div>
              </div>

              {/* BỘ LỌC VÀ TÌM KIẾM */}
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <input 
                  type="text" 
                  placeholder="Tìm kiếm tiêu đề, link, email..." 
                  value={searchQuery}
                  onChange={e => { setSearchQuery(e.target.value); setFramesPage(1); }}
                  className="input flex-1 min-w-[250px]"
                />
                <select 
                  value={timeFilter}
                  onChange={e => { setTimeFilter(e.target.value); setFramesPage(1); }}
                  className="input min-w-[180px]"
                >
                  <option value="all">Tất cả thời gian</option>
                  <option value="today">Hôm nay</option>
                  <option value="week">Trong 7 ngày qua</option>
                  <option value="month">Trong tháng này</option>
                </select>
              </div>
              
              {loadingFrames ? <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>Đang tải dữ liệu...</p> : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem', whiteSpace: 'nowrap' }}>
                    <thead>
                      <tr style={{ background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
                        <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Ảnh</th>
                        <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Tiêu đề</th>
                        <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Đường dẫn</th>
                        <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Lượt xem</th>
                        <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Lượt tải</th>
                        <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Người tạo</th>
                        <th style={{ padding: '1rem', textAlign: 'right', fontWeight: 600, color: 'var(--text-secondary)', position: 'sticky', right: 0, background: 'var(--bg-secondary)', zIndex: 1, borderLeft: '1px solid var(--border)' }}>Hành động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {frames.length === 0 ? (
                        <tr><td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Chưa có khung hình nào.</td></tr>
                      ) : paginatedFrames.map((frame: any) => (
                        <tr key={frame.id} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '0.75rem 1rem' }}><img src={getThumbnailUrl(frame.imageUrl)} alt={frame.title} style={{ width: '50px', height: '50px', objectFit: 'contain', borderRadius: '0.5rem', background: '#f1f5f9' }} /></td>
                          <td style={{ padding: '0.75rem 1rem', color: 'var(--text-primary)', fontWeight: 500 }}>{frame.title}</td>
                          <td style={{ padding: '0.75rem 1rem', color: 'var(--text-secondary)' }}>/f/{frame.slug}</td>
                          <td style={{ padding: '0.75rem 1rem', color: 'var(--text-secondary)' }}>{frame.views || 0}</td>
                          <td style={{ padding: '0.75rem 1rem', color: 'var(--text-secondary)' }}>{frame.downloads || 0}</td>
                          <td style={{ padding: '0.75rem 1rem', color: 'var(--text-secondary)' }}>{frame.user?.name || frame.user?.email || 'N/A'}</td>
                          <td style={{ padding: '0.75rem 1rem', textAlign: 'right', position: 'sticky', right: 0, background: 'var(--bg-primary)', zIndex: 1, borderLeft: '1px solid var(--border)' }}>
                            <a href={`/f/${frame.slug}`} target="_blank" rel="noopener noreferrer" style={{ color: '#10b981', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500, fontSize: '0.875rem', marginRight: '1rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}><Eye size={16} /><span className="action-text">Xem</span></a>
                            <button onClick={() => navigate('/tao-khung', { state: { frame, isAdminEdit: true } })} style={{ color: 'var(--primary)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500, fontSize: '0.875rem', marginRight: '1rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}><Edit size={16} /><span className="action-text">Sửa</span></button>
                            <button onClick={() => deleteFrame(frame.id)} style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500, fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}><Trash2 size={16} /><span className="action-text">Xóa</span></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  
                  {/* Pagination Frames */}
                  {totalFramePages > 1 && (
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1.5rem' }}>
                      {Array.from({ length: totalFramePages }).map((_, idx) => (
                        <button
                          key={idx}
                          onClick={() => setFramesPage(idx + 1)}
                          style={{
                            padding: '0.5rem 1rem',
                            borderRadius: '0.5rem',
                            border: '1px solid var(--border)',
                            background: framesPage === idx + 1 ? 'var(--primary)' : 'var(--bg-secondary)',
                            color: framesPage === idx + 1 ? '#fff' : 'var(--text-primary)',
                            cursor: 'pointer'
                          }}
                        >
                          {idx + 1}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB: USERS */}
          {activeTab === 'users' && (
            <div>
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>Danh sách Người Dùng ({filteredUsers.length})</h2>
                <div style={{ display: 'flex', gap: '1rem', marginLeft: 'auto' }}>
                  <button onClick={() => setEditingUser({ role: 'USER' })} className="btn btn-primary" style={{ padding: '0.5rem 1rem', borderRadius: '0.5rem' }}>+ Tạo mới</button>
                  <button onClick={fetchUsers} className="btn" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', color: 'var(--text-primary)', padding: '0.5rem 1rem', borderRadius: '0.5rem' }}>Tải lại</button>
                </div>
              </div>

              {/* TAB TÀI KHOẢN THEO TRẠNG THÁI */}
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
                {([
                  {
                    key: 'active' as const,
                    label: 'Tài khoản đang hoạt động',
                    count: users.filter((u: any) => u.role !== 'DISABLED').length
                  },
                  {
                    key: 'disabled' as const,
                    label: 'Tài khoản ngừng kích hoạt',
                    count: users.filter((u: any) => u.role === 'DISABLED').length
                  }
                ]).map(tab => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setUserStatusTab(tab.key);
                      setUserRoleFilter('all');
                      setUsersPage(1);
                    }}
                    style={{
                      border: 'none',
                      borderBottom: userStatusTab === tab.key ? '2px solid var(--primary)' : '2px solid transparent',
                      background: 'transparent',
                      color: userStatusTab === tab.key ? 'var(--primary)' : 'var(--text-secondary)',
                      padding: '0.75rem 1rem',
                      cursor: 'pointer',
                      fontWeight: userStatusTab === tab.key ? 700 : 500
                    }}
                  >
                    {tab.label} ({tab.count})
                  </button>
                ))}
              </div>

              {/* BỘ LỌC VÀ TÌM KIẾM TÀI KHOẢN */}
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <input 
                  type="text" 
                  placeholder="Tìm kiếm email, tên người dùng..." 
                  value={userSearchQuery}
                  onChange={e => { setUserSearchQuery(e.target.value); setUsersPage(1); }}
                  className="input flex-1 min-w-[250px]"
                />
                <select 
                  value={userRoleFilter}
                  onChange={e => { setUserRoleFilter(e.target.value); setUsersPage(1); }}
                  className="input"
                >
                  <option value="all">Tất cả vai trò & trạng thái</option>
                  <option value="ADMIN">Quản trị (ADMIN)</option>
                  <option value="USER">Người dùng hoạt động (USER)</option>
                  <option value="DISABLED">Đã vô hiệu hóa (DISABLED)</option>
                </select>
                <select 
                  value={userTimeFilter}
                  onChange={e => { setUserTimeFilter(e.target.value); setUsersPage(1); }}
                  className="input"
                >
                  <option value="all">Tất cả thời gian</option>
                  <option value="today">Hôm nay</option>
                  <option value="week">Trong 7 ngày qua</option>
                  <option value="month">Trong tháng này</option>
                </select>
              </div>
              
              {loadingUsers ? <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>Đang tải dữ liệu...</p> : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem', whiteSpace: 'nowrap' }}>
                    <thead>
                      <tr style={{ background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
                        <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Email</th>
                        <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Tên</th>
                        <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Vai trò</th>
                        <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Hạn Sử Dụng</th>
                        <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Trạng thái</th>
                        <th style={{ padding: '1rem', textAlign: 'right', fontWeight: 600, color: 'var(--text-secondary)', position: 'sticky', right: 0, background: 'var(--bg-secondary)', zIndex: 1, borderLeft: '1px solid var(--border)' }}>Hành động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.length === 0 ? (
                        <tr><td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Không có người dùng.</td></tr>
                      ) : paginatedUsers.map((u: any) => {
                        const isDisabled = u.role === 'DISABLED';
                        
                        let uExpired = false;
                        let uDays = 0;
                        if (u.role === 'ADMIN' || u.isLifetime) {
                          uDays = 99999;
                          uExpired = false;
                        } else if (u.subscriptionExpiresAt) {
                          const expDate = new Date(u.subscriptionExpiresAt);
                          const now = new Date();
                          
                          // Tính số ngày còn lại theo mốc ngày dương lịch:
                          // Đưa ngày hiện tại về đầu ngày (00:00:00) và ngày hết hạn về cuối ngày (23:59:59.999)
                          const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
                          const endOfExpiryDay = new Date(expDate.getFullYear(), expDate.getMonth(), expDate.getDate(), 23, 59, 59, 999).getTime();
                          
                          if (expDate.getTime() <= now.getTime()) {
                            // Đã thực sự quá thời điểm hết hạn
                            uDays = 0;
                            uExpired = true;
                          } else {
                            // Số ngày lịch còn lại tính cả ngày hiện tại cho đến ngày hết hạn
                            const diffDays = Math.ceil((endOfExpiryDay - startOfToday) / (1000 * 60 * 60 * 24)) - 1;
                            uDays = Math.max(0, diffDays);
                            uExpired = uDays <= 0 && expDate.getTime() <= now.getTime();
                          }
                        } else {
                          uExpired = true;
                        }

                        return (
                          <tr key={u.id} style={{ borderBottom: '1px solid var(--border)', opacity: isDisabled ? 0.75 : 1 }}>
                            <td style={{ padding: '1rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                              {u.email}
                              {isDisabled && <span style={{ marginLeft: '6px', fontSize: '0.72rem', color: '#ef4444', fontWeight: 600 }}>(Khóa)</span>}
                            </td>
                            <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{u.name || 'N/A'}</td>
                            <td style={{ padding: '1rem' }}>
                              <span style={{ 
                                padding: '0.25rem 0.5rem', 
                                background: u.role === 'ADMIN' ? '#dbeafe' : isDisabled ? '#fee2e2' : '#f1f5f9', 
                                color: u.role === 'ADMIN' ? '#1d4ed8' : isDisabled ? '#b91c1c' : '#475569', 
                                borderRadius: '0.25rem', 
                                fontSize: '0.75rem', 
                                fontWeight: 600 
                              }}>
                                {u.role === 'ADMIN' ? 'ADMIN' : isDisabled ? 'DISABLED' : 'USER'}
                              </span>
                            </td>
                            <td style={{ padding: '1rem' }}>
                              {u.isLifetime ? (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: '#059669', fontWeight: 700, fontSize: '0.8rem', background: '#ecfdf5', padding: '0.2rem 0.55rem', borderRadius: '0.25rem' }}>
                                  <Crown size={13} /> Vĩnh Viễn
                                </span>
                              ) : u.role === 'ADMIN' ? (
                                <span style={{ color: '#2563eb', fontWeight: 600, fontSize: '0.8rem' }}>Không giới hạn</span>
                              ) : (
                                <div>
                                  <span style={{ 
                                    display: 'inline-block',
                                    fontWeight: 700, 
                                    fontSize: '0.78rem',
                                    color: uExpired ? '#dc2626' : '#1d4ed8',
                                    background: uExpired ? '#fef2f2' : '#eff6ff',
                                    padding: '0.15rem 0.5rem',
                                    borderRadius: '0.25rem',
                                    border: uExpired ? '1px solid #fecaca' : '1px solid #bfdbfe'
                                  }}>
                                    {uExpired ? 'Hết hạn' : `Còn ${uDays} ngày`}
                                  </span>
                                  {u.subscriptionExpiresAt && (
                                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                                      {new Date(u.subscriptionExpiresAt).toLocaleDateString('vi-VN')}
                                    </div>
                                  )}
                                </div>
                              )}
                            </td>
                            <td style={{ padding: '1rem' }}>
                              <span style={{ 
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                padding: '0.25rem 0.6rem', 
                                background: isDisabled ? '#fee2e2' : '#dcfce7', 
                                color: isDisabled ? '#dc2626' : '#15803d', 
                                borderRadius: '999px', 
                                fontSize: '0.75rem', 
                                fontWeight: 700 
                              }}>
                                {isDisabled ? <ShieldAlert size={12} /> : <ShieldCheck size={12} />}
                                {isDisabled ? 'Đã Vô Hiệu Hóa' : 'Đang Hoạt Động'}
                              </span>
                            </td>
                            <td style={{ padding: '1rem', textAlign: 'right', position: 'sticky', right: 0, background: 'var(--bg-primary)', zIndex: 1, borderLeft: '1px solid var(--border)' }}>
                              {u.role !== 'ADMIN' && (
                                <button
                                  onClick={() => { setQuickExtendUser(u); setExtendDaysInput(30); }}
                                  style={{
                                    color: '#059669',
                                    background: '#ecfdf5',
                                    border: '1px solid #a7f3d0',
                                    borderRadius: '0.35rem',
                                    padding: '0.25rem 0.5rem',
                                    cursor: 'pointer',
                                    fontWeight: 600,
                                    fontSize: '0.78rem',
                                    marginRight: '0.65rem',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.25rem'
                                  }}
                                  title="Gia hạn thêm ngày sử dụng cho tài khoản này"
                                >
                                  <Crown size={14} /> +Ngày
                                </button>
                              )}
                              {u.id !== user?.id && (
                                <button 
                                  onClick={() => toggleUserStatus(u)} 
                                  style={{ 
                                    color: isDisabled ? '#16a34a' : '#ea580c', 
                                    background: 'none', 
                                    border: 'none', 
                                    cursor: 'pointer', 
                                    fontWeight: 600, 
                                    fontSize: '0.875rem', 
                                    marginRight: '0.85rem', 
                                    display: 'inline-flex', 
                                    alignItems: 'center', 
                                    gap: '0.25rem' 
                                  }}
                                  title={isDisabled ? 'Bấm để kích hoạt tài khoản' : 'Bấm để vô hiệu hóa tài khoản'}
                                >
                                  {isDisabled ? <UserCheck size={16} /> : <UserX size={16} />}
                                  <span className="action-text">{isDisabled ? 'Kích hoạt' : 'Khóa'}</span>
                                </button>
                              )}
                              <button onClick={() => setEditingUser(u)} style={{ color: 'var(--primary)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500, fontSize: '0.875rem', marginRight: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}><Edit size={16} /><span className="action-text">Sửa</span></button>
                              {u.id !== user?.id && (
                                <button onClick={() => deleteUser(u.id)} style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500, fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}><Trash2 size={16} /><span className="action-text">Xóa</span></button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {/* Pagination Users */}
                  {totalUserPages > 1 && (
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1.5rem' }}>
                      {Array.from({ length: totalUserPages }).map((_, idx) => (
                        <button
                          key={idx}
                          onClick={() => setUsersPage(idx + 1)}
                          style={{
                            padding: '0.5rem 1rem',
                            borderRadius: '0.5rem',
                            border: '1px solid var(--border)',
                            background: usersPage === idx + 1 ? 'var(--primary)' : 'var(--bg-secondary)',
                            color: usersPage === idx + 1 ? '#fff' : 'var(--text-primary)',
                            cursor: 'pointer'
                          }}
                        >
                          {idx + 1}
                        </button>
                      ))}
                    </div>
                  )}

                </div>
              )}
            </div>
          )}

          {/* TAB: ORDERS (QUẢN LÝ GIA HẠN & CHUYỂN KHOẢN) */}
          {activeTab === 'orders' && (
            <div>
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                    Yêu Cầu Gia Hạn & Chuyển Khoản ({orders.length})
                  </h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>
                    Kiểm tra sao kê tài khoản ngân hàng khớp với <strong>Mã Chuyển Khoản</strong> và bấm <strong>Duyệt</strong> để hệ thống tự động cộng hạn dùng cho thành viên.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '1rem', marginLeft: 'auto' }}>
                  <button onClick={fetchOrders} className="btn" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', color: 'var(--text-primary)', padding: '0.5rem 1rem', borderRadius: '0.5rem' }}>Tải lại</button>
                </div>
              </div>

              {/* THỐNG KÊ DOANH THU & TỔNG TIỀN ĐÃ BÁN */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
                {/* Card 1: Tổng tiền đã duyệt (Doanh thu thực tế) */}
                <div style={{
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08), rgba(5, 150, 105, 0.03))',
                  border: '1.5px solid #a7f3d0',
                  borderRadius: '1rem',
                  padding: '1.25rem 1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  boxShadow: '0 2px 8px rgba(16, 185, 129, 0.08)'
                }}>
                  <div style={{
                    width: '50px',
                    height: '50px',
                    borderRadius: '14px',
                    background: '#d1fae5',
                    color: '#059669',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    boxShadow: '0 2px 6px rgba(16, 185, 129, 0.15)'
                  }}>
                    <CheckCircle size={26} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#047857', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Doanh Thu Đã Duyệt
                    </div>
                    <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#065f46', lineHeight: 1.2, margin: '0.2rem 0' }}>
                      {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(totalApprovedAmount)}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 500 }}>
                      {approvedOrders.length} đơn đã kích hoạt thành công
                    </div>
                  </div>
                </div>

                {/* Card 2: Tiền đang chờ duyệt */}
                <div style={{
                  background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.08), rgba(202, 138, 4, 0.03))',
                  border: '1.5px solid #fde047',
                  borderRadius: '1rem',
                  padding: '1.25rem 1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  boxShadow: '0 2px 8px rgba(234, 179, 8, 0.08)'
                }}>
                  <div style={{
                    width: '50px',
                    height: '50px',
                    borderRadius: '14px',
                    background: '#fef08a',
                    color: '#b45309',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    boxShadow: '0 2px 6px rgba(234, 179, 8, 0.15)'
                  }}>
                    <Clock size={26} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#a16207', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Tiền Đang Chờ Duyệt
                    </div>
                    <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#854d0e', lineHeight: 1.2, margin: '0.2rem 0' }}>
                      {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(totalPendingAmount)}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#a16207', fontWeight: 500 }}>
                      {pendingOrders.length} đơn người dùng vừa bấm xác nhận
                    </div>
                  </div>
                </div>

                {/* Card 3: Tổng số tiền đã bán (tất cả đơn người dùng bấm xác nhận CK) */}
                <div style={{
                  background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.08), rgba(37, 99, 235, 0.03))',
                  border: '1.5px solid #bfdbfe',
                  borderRadius: '1rem',
                  padding: '1.25rem 1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  boxShadow: '0 2px 8px rgba(59, 130, 246, 0.08)'
                }}>
                  <div style={{
                    width: '50px',
                    height: '50px',
                    borderRadius: '14px',
                    background: '#dbeafe',
                    color: '#2563eb',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    boxShadow: '0 2px 6px rgba(37, 99, 235, 0.15)'
                  }}>
                    <Banknote size={26} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#1d4ed8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Tổng Tiền Đã Bán (Đã Xác Nhận CK)
                    </div>
                    <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#1e40af', lineHeight: 1.2, margin: '0.2rem 0' }}>
                      {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(totalSalesAmount)}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#2563eb', fontWeight: 500 }}>
                      {validOrders.length} đơn người dùng đã bấm thanh toán
                    </div>
                  </div>
                </div>
              </div>

              {/* BỘ LỌC VÀ TÌM KIẾM ĐƠN HÀNG */}
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <input 
                  type="text" 
                  placeholder="Tìm theo mã chuyển khoản (GH...), email, tên gói..." 
                  value={orderSearchQuery}
                  onChange={e => { setOrderSearchQuery(e.target.value); setOrdersPage(1); }}
                  className="input flex-1 min-w-[250px]"
                />
                <select 
                  value={orderStatusFilter}
                  onChange={e => { setOrderStatusFilter(e.target.value); setOrdersPage(1); }}
                  className="input"
                >
                  <option value="all">Tất cả trạng thái</option>
                  <option value="PENDING">Chờ xác nhận (PENDING)</option>
                  <option value="APPROVED">Đã duyệt (APPROVED)</option>
                  <option value="REJECTED">Đã từ chối (REJECTED)</option>
                </select>
              </div>

              {loadingOrders ? (
                <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>Đang tải danh sách đơn...</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem', whiteSpace: 'nowrap' }}>
                    <thead>
                      <tr style={{ background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
                        <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Mã CK</th>
                        <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Người mua</th>
                        <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Gói đăng ký</th>
                        <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Số tiền</th>
                        <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Thời gian tạo</th>
                        <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600, color: 'var(--text-secondary)' }}>Trạng thái</th>
                        <th style={{ padding: '1rem', textAlign: 'right', fontWeight: 600, color: 'var(--text-secondary)', position: 'sticky', right: 0, background: 'var(--bg-secondary)', zIndex: 1, borderLeft: '1px solid var(--border)' }}>Hành động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedOrders.map((order: any) => {
                          const isPending = order.status === 'PENDING';
                          const isApproved = order.status === 'APPROVED';
                          const isRejected = order.status === 'REJECTED';

                          return (
                            <tr key={order.id} style={{ borderBottom: '1px solid var(--border)' }}>
                              <td style={{ padding: '1rem' }}>
                                <span style={{ 
                                  fontFamily: 'monospace', 
                                  fontWeight: 700, 
                                  color: '#dc2626', 
                                  background: '#fef2f2', 
                                  padding: '0.2rem 0.5rem', 
                                  borderRadius: '0.25rem',
                                  border: '1px dashed #fca5a5'
                                }}>
                                  {order.transferCode}
                                </span>
                              </td>
                              <td style={{ padding: '1rem' }}>
                                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{order.user?.email || 'N/A'}</div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{order.user?.name}</div>
                              </td>
                              <td style={{ padding: '1rem' }}>
                                <span style={{ fontWeight: 600, color: 'var(--primary)' }}>{order.planTitle}</span>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                  {order.planDays >= 99999 ? 'Vĩnh viễn' : `+${order.planDays} ngày`}
                                </div>
                              </td>
                              <td style={{ padding: '1rem', fontWeight: 700, color: '#059669' }}>
                                {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(order.amount)}
                              </td>
                              <td style={{ padding: '1rem', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                                {new Date(order.createdAt).toLocaleString('vi-VN')}
                              </td>
                              <td style={{ padding: '1rem' }}>
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem',
                                  padding: '0.25rem 0.6rem',
                                  borderRadius: '999px',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  background: isApproved ? '#dcfce7' : isRejected ? '#fee2e2' : '#fef9c3',
                                  color: isApproved ? '#15803d' : isRejected ? '#b91c1c' : '#a16207',
                                  border: isApproved ? '1px solid #86efac' : isRejected ? '1px solid #fca5a5' : '1px solid #fde047'
                                }}>
                                  {isApproved && <CheckCircle size={12} />}
                                  {isRejected && <XCircle size={12} />}
                                  {isPending && <Clock size={12} />}
                                  {isApproved ? 'ĐÃ DUYỆT' : isRejected ? 'TỪ CHỐI' : 'CHỜ DUYỆT'}
                                </span>
                              </td>
                              <td style={{ padding: '1rem', textAlign: 'right', position: 'sticky', right: 0, background: 'var(--bg-primary)', zIndex: 1, borderLeft: '1px solid var(--border)' }}>
                                {isPending && (
                                  <>
                                    <button
                                      onClick={() => handleUpdateOrderStatus(order.id, 'APPROVED')}
                                      style={{
                                        color: '#15803d',
                                        background: '#dcfce7',
                                        border: '1px solid #86efac',
                                        borderRadius: '0.35rem',
                                        padding: '0.3rem 0.65rem',
                                        fontWeight: 600,
                                        fontSize: '0.78rem',
                                        cursor: 'pointer',
                                        marginRight: '0.5rem',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.25rem'
                                      }}
                                      title="Duyệt đơn và kích hoạt ngày dùng cho tài khoản"
                                    >
                                      <Check size={14} /> Duyệt đơn
                                    </button>
                                    <button
                                      onClick={() => handleUpdateOrderStatus(order.id, 'REJECTED')}
                                      style={{
                                        color: '#b91c1c',
                                        background: '#fee2e2',
                                        border: '1px solid #fca5a5',
                                        borderRadius: '0.35rem',
                                        padding: '0.3rem 0.65rem',
                                        fontWeight: 600,
                                        fontSize: '0.78rem',
                                        cursor: 'pointer',
                                        marginRight: '0.5rem'
                                      }}
                                    >
                                      Từ chối
                                    </button>
                                  </>
                                )}
                                <button
                                  onClick={() => handleDeleteOrder(order.id)}
                                  style={{
                                    color: '#ef4444',
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                    padding: '0.3rem',
                                    display: 'inline-flex',
                                    alignItems: 'center'
                                  }}
                                  title="Xóa đơn"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                    {paginatedOrders.length > 0 && (
                      <tfoot>
                        <tr style={{ background: 'var(--bg-secondary)', borderTop: '2px solid var(--border)', fontWeight: 700 }}>
                          <td colSpan={3} style={{ padding: '0.85rem 1rem', textAlign: 'right', color: 'var(--text-secondary)' }}>
                            Tổng tiền hiển thị trang này ({paginatedOrders.length} đơn):
                          </td>
                          <td style={{ padding: '0.85rem 1rem', color: '#059669', fontSize: '0.95rem' }}>
                            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
                              paginatedOrders.reduce((sum: number, o: any) => sum + (Number(o.amount) || 0), 0)
                            )}
                          </td>
                          <td colSpan={3} style={{ padding: '0.85rem 1rem' }}></td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                  {orders.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-secondary)' }}>
                      Chưa có yêu cầu gia hạn nào từ người dùng.
                    </div>
                  )}

                  {/* Pagination Orders */}
                  {filteredOrders.length > 0 && (
                    <div 
                      className="flex flex-col sm:flex-row justify-between items-center gap-4"
                      style={{
                        marginTop: '1.5rem',
                        padding: '1.25rem 0.5rem 0.5rem',
                        borderTop: '1px solid var(--border)',
                        fontSize: '0.875rem',
                        color: 'var(--text-secondary)'
                      }}
                    >
                      {/* Left: Summary & Rows per page selector */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
                        <span>
                          Hiển thị <strong>{(ordersPage - 1) * ordersPerPage + 1}</strong> - <strong>{Math.min(ordersPage * ordersPerPage, filteredOrders.length)}</strong> trên tổng số <strong>{filteredOrders.length}</strong> đơn hàng
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Mỗi trang:</span>
                          <select 
                            value={ordersPerPage}
                            onChange={(e) => {
                              setOrdersPerPage(Number(e.target.value));
                              setOrdersPage(1);
                            }}
                            style={{
                              padding: '0.3rem 0.6rem',
                              borderRadius: '0.4rem',
                              border: '1px solid var(--border)',
                              background: 'var(--bg-secondary)',
                              color: 'var(--text-primary)',
                              fontSize: '0.82rem',
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            <option value={5}>5 đơn</option>
                            <option value={10}>10 đơn</option>
                            <option value={20}>20 đơn</option>
                            <option value={50}>50 đơn</option>
                            <option value={100}>100 đơn</option>
                          </select>
                        </div>
                      </div>

                      {/* Right: Prev, Page Buttons, Next */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <button
                          type="button"
                          disabled={ordersPage <= 1}
                          onClick={() => setOrdersPage(p => Math.max(1, p - 1))}
                          style={{
                            padding: '0.45rem 0.85rem',
                            borderRadius: '0.5rem',
                            border: '1px solid var(--border)',
                            background: 'var(--bg-secondary)',
                            color: ordersPage <= 1 ? 'var(--text-muted)' : 'var(--text-primary)',
                            cursor: ordersPage <= 1 ? 'not-allowed' : 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            fontSize: '0.82rem',
                            fontWeight: 600,
                            opacity: ordersPage <= 1 ? 0.5 : 1,
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <ChevronLeft size={16} /> <span>Trước</span>
                        </button>

                        {/* Page Numbers */}
                        {Array.from({ length: totalOrderPages }).map((_, idx) => {
                          const pageNum = idx + 1;
                          const isActive = ordersPage === pageNum;
                          return (
                            <button
                              key={pageNum}
                              type="button"
                              onClick={() => setOrdersPage(pageNum)}
                              style={{
                                minWidth: '36px',
                                height: '36px',
                                padding: '0 0.5rem',
                                borderRadius: '0.5rem',
                                border: isActive ? '1px solid var(--primary)' : '1px solid var(--border)',
                                background: isActive ? 'var(--primary)' : 'var(--bg-secondary)',
                                color: isActive ? '#ffffff' : 'var(--text-primary)',
                                fontWeight: 700,
                                fontSize: '0.85rem',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'all 0.15s ease',
                                boxShadow: isActive ? '0 2px 6px rgba(37, 99, 235, 0.25)' : 'none'
                              }}
                            >
                              {pageNum}
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          disabled={ordersPage >= totalOrderPages}
                          onClick={() => setOrdersPage(p => Math.min(totalOrderPages, p + 1))}
                          style={{
                            padding: '0.45rem 0.85rem',
                            borderRadius: '0.5rem',
                            border: '1px solid var(--border)',
                            background: 'var(--bg-secondary)',
                            color: ordersPage >= totalOrderPages ? 'var(--text-muted)' : 'var(--text-primary)',
                            cursor: ordersPage >= totalOrderPages ? 'not-allowed' : 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            fontSize: '0.82rem',
                            fontWeight: 600,
                            opacity: ordersPage >= totalOrderPages ? 0.5 : 1,
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <span>Sau</span> <ChevronRight size={16} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB: URLS */}
          {activeTab === 'urls' && (
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', flex: 1 }}>
                  <input
                    type="text"
                    placeholder="Tìm kiếm link, alias, tên/email người tạo..."
                    value={urlSearchQuery}
                    onChange={(e) => { setUrlSearchQuery(e.target.value); setUrlsPage(1); }}
                    style={{ flex: 1, minWidth: '220px', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                  />
                  <select
                    value={urlUserFilter}
                    onChange={(e) => { setUrlUserFilter(e.target.value); setUrlsPage(1); }}
                    style={{ minWidth: '220px', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                  >
                    <option value="all">Tất cả người tạo ({urls.length})</option>
                    <option value="guest">Khách vãng lai (Chưa đăng nhập)</option>
                    {users.map((u: any) => (
                      <option key={u.id} value={u.id}>
                        {u.name ? `${u.name} (${u.email})` : u.email}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {loadingUrls ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Đang tải dữ liệu...</div>
              ) : paginatedUrls.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Không tìm thấy link nào</div>
              ) : (
                <div style={{ overflowX: 'auto', borderRadius: '0.5rem', border: '1px solid var(--border)' }}>
                  <table style={{ width: '100%', minWidth: '800px', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead style={{ background: 'var(--bg-secondary)' }}>
                      <tr>
                        <th style={{ padding: '1rem', borderBottom: '1px solid var(--border)', fontWeight: 600, color: 'var(--text-secondary)' }}>ID</th>
                        <th style={{ padding: '1rem', borderBottom: '1px solid var(--border)', fontWeight: 600, color: 'var(--text-secondary)' }}>Link nguồn</th>
                        <th style={{ padding: '1rem', borderBottom: '1px solid var(--border)', fontWeight: 600, color: 'var(--text-secondary)' }}>Rút gọn (Alias)</th>
                        <th style={{ padding: '1rem', borderBottom: '1px solid var(--border)', fontWeight: 600, color: 'var(--text-secondary)' }}>Người tạo</th>
                        <th style={{ padding: '1rem', borderBottom: '1px solid var(--border)', fontWeight: 600, color: 'var(--text-secondary)' }}>Ngày tạo</th>
                        <th style={{ padding: '1rem', borderBottom: '1px solid var(--border)', fontWeight: 600, color: 'var(--text-secondary)' }}>Hiệu lực</th>
                        <th style={{ padding: '1rem', borderBottom: '1px solid var(--border)', fontWeight: 600, color: 'var(--text-secondary)' }}>Mật khẩu</th>
                        <th style={{ padding: '1rem', borderBottom: '1px solid var(--border)', fontWeight: 600, color: 'var(--text-secondary)' }}>Lượt click</th>
                        <th style={{ padding: '1rem', borderBottom: '1px solid var(--border)', fontWeight: 600, color: 'var(--text-secondary)' }}>Trạng thái</th>
                        <th style={{ padding: '1rem', borderBottom: '1px solid var(--border)', fontWeight: 600, color: 'var(--text-secondary)', position: 'sticky', right: 0, background: 'var(--bg-secondary)', zIndex: 1, borderLeft: '1px solid var(--border)' }}>Hành động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedUrls.map((u: any) => {
                        const isExpiredUrl = u.expires_at ? new Date() > new Date(u.expires_at) : false;
                        const isActive = u.is_active !== false && !isExpiredUrl;
                        const isPwdVisible = !!visibleUrlPasswords[u.id];
                        return (
                        <tr key={u.id} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.2s', opacity: isActive ? 1 : 0.72 }}>
                          <td style={{ padding: '1rem' }}>{u.id}</td>
                          <td style={{ padding: '1rem', maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={u.original_url}>{u.original_url}</td>
                          <td style={{ padding: '1rem', fontWeight: 'bold' }}>{u.alias}</td>
                          <td style={{ padding: '1rem', whiteSpace: 'nowrap' }}>
                            {u.ownerEmail ? (
                              <div>
                                <div style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-primary)' }}>{u.ownerName || 'Người dùng'}</div>
                                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{u.ownerEmail}</div>
                              </div>
                            ) : (
                              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Khách vãng lai</span>
                            )}
                          </td>
                          <td style={{ padding: '1rem', fontSize: '0.82rem' }}>{u.created_at ? new Date(u.created_at).toLocaleDateString('vi-VN') : '-'}</td>
                          <td style={{ padding: '1rem', whiteSpace: 'nowrap', fontSize: '0.82rem' }}>
                            {u.expires_at ? (
                              <span style={{ color: isExpiredUrl ? '#dc2626' : 'var(--text-primary)', fontWeight: isExpiredUrl ? 700 : 500 }}>
                                {new Date(u.expires_at).toLocaleDateString('vi-VN')}
                                {isExpiredUrl && ' (Hết hạn)'}
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)' }}>Vĩnh viễn</span>
                            )}
                          </td>
                          <td style={{ padding: '1rem', whiteSpace: 'nowrap' }}>
                            {u.password ? (
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem' }}>
                                <span style={{ fontFamily: 'monospace', background: 'var(--bg-secondary)', padding: '0.2rem 0.45rem', borderRadius: '4px', border: '1px solid var(--border)' }}>
                                  {isPwdVisible ? u.password : '••••••'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setVisibleUrlPasswords(p => ({ ...p, [u.id]: !p[u.id] }))}
                                  style={{ background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer', padding: '2px', display: 'inline-flex' }}
                                  title={isPwdVisible ? 'Ẩn mật khẩu' : 'Xem mật khẩu'}
                                >
                                  <Eye size={14} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => clearUrlPassword(u)}
                                  style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 600 }}
                                  title="Xóa mật khẩu"
                                >
                                  Xóa MK
                                </button>
                              </div>
                            ) : (
                              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Công khai</span>
                            )}
                          </td>
                          <td style={{ padding: '1rem', fontWeight: 600, color: 'var(--primary)' }}>{u.clicks || 0}</td>
                          <td style={{ padding: '1rem', whiteSpace: 'nowrap' }}>
                            <span style={{
                              padding: '0.25rem 0.6rem',
                              borderRadius: '999px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              background: isActive ? '#dcfce7' : '#fee2e2',
                              color: isActive ? '#15803d' : '#b91c1c'
                            }}>
                              {isActive ? 'Đang kích hoạt' : isExpiredUrl ? 'Hết hạn (Đã ngưng)' : 'Ngưng kích hoạt'}
                            </span>
                          </td>
                          <td style={{ padding: '1rem', position: 'sticky', right: 0, background: 'var(--bg-primary)', zIndex: 1, borderLeft: '1px solid var(--border)' }}>
                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'nowrap' }}>
                              <button
                                type="button"
                                onClick={() => toggleUrlActive(u)}
                                className="btn"
                                style={{
                                  padding: '0.5rem 0.65rem',
                                  background: isActive ? '#f59e0b' : '#10b981',
                                  color: 'white',
                                  borderRadius: '0.375rem',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.25rem',
                                  whiteSpace: 'nowrap'
                                }}
                                title={isActive ? 'Ngưng kích hoạt link này' : 'Kích hoạt lại link này'}
                              >
                                {isActive ? <Lock size={15} /> : <Unlock size={15} />}
                                <span className="action-text">{isActive ? 'Ngưng' : 'Kích hoạt'}</span>
                              </button>
                              <a href={`/${u.alias}`} target="_blank" rel="noopener noreferrer" className="btn" style={{ padding: '0.5rem', background: '#10b981', color: 'white', borderRadius: '0.375rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}><ExternalLink size={16} /><span className="action-text">Truy cập</span></a>
                              <button onClick={() => setEditingUrl(u)} className="btn" style={{ padding: '0.5rem', background: '#3b82f6', color: 'white', borderRadius: '0.375rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}><Edit size={16} /><span className="action-text">Sửa</span></button>
                              <button onClick={() => deleteUrl(u.id)} className="btn" style={{ padding: '0.5rem', background: '#ef4444', color: 'white', borderRadius: '0.375rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}><Trash2 size={16} /><span className="action-text">Xóa</span></button>
                            </div>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination */}
              {totalUrlPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem', padding: '1rem', background: 'var(--bg-secondary)', borderRadius: '0.5rem' }}>
                  <button 
                    onClick={() => setUrlsPage(p => Math.max(1, p - 1))} 
                    disabled={urlsPage === 1}
                    className="btn" style={{ background: 'var(--bg-primary)', opacity: urlsPage === 1 ? 0.5 : 1 }}
                  >Trước</button>
                  <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                    Trang {urlsPage} / {totalUrlPages}
                  </span>
                  <button 
                    onClick={() => setUrlsPage(p => Math.min(totalUrlPages, p + 1))} 
                    disabled={urlsPage === totalUrlPages}
                    className="btn" style={{ background: 'var(--bg-primary)', opacity: urlsPage === totalUrlPages ? 0.5 : 1 }}
                  >Sau</button>
                </div>
              )}
            </div>
          )}

          {/* TAB: SETTINGS */}
          {activeTab === 'settings' && (
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '1.5rem' }}>Cấu Hình Hệ Thống</h2>
              
              {/* Setting Sub Tabs */}
              <div className="flex gap-2 mb-8 border-b border-[var(--border)] overflow-x-auto whitespace-nowrap">
                {[
                  { id: 'google', label: 'Đăng Nhập Google' },
                  { id: 'drive', label: 'Google Drive' },
                  { id: 'email', label: 'Cấu hình Email (SMTP)' },
                  { id: 'gemini', label: 'Cấu hình AI (Gemini)' },
                  { id: 'payment', label: 'Ngân Hàng & Bảng Giá Gói' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveSettingsTab(tab.id)}
                    style={{
                      padding: '0.75rem 1.5rem',
                      background: 'transparent',
                      border: 'none',
                      borderBottom: activeSettingsTab === tab.id ? '2px solid var(--primary)' : '2px solid transparent',
                      color: activeSettingsTab === tab.id ? 'var(--primary)' : 'var(--text-secondary)',
                      fontWeight: activeSettingsTab === tab.id ? 600 : 500,
                      cursor: 'pointer'
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {loadingSettings ? <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>Đang tải dữ liệu...</p> : (
                <form onSubmit={saveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
                  
                  {/* Google OAuth Section */}
                  {activeSettingsTab === 'google' && (
                  <div>
                    <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--primary)', marginBottom: '1rem', paddingBottom: '0.5rem' }}>Đăng nhập Google (OAuth 2.0)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Client ID</label>
                        <input type="text" value={settings.googleClientId} onChange={e => handleSettingChange('googleClientId', e.target.value)} style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.875rem' }} placeholder="GCP Client ID..." />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Client Secret</label>
                        <input type="password" value={settings.googleClientSecret} onChange={e => handleSettingChange('googleClientSecret', e.target.value)} style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.875rem' }} placeholder="GCP Client Secret..." />
                      </div>
                    </div>
                  </div>
                  )}

                  {/* Google Drive Section */}
                  {activeSettingsTab === 'drive' && (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                      <div>
                        <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--primary)', margin: 0 }}>Lưu trữ Google Share Team Drive</h3>
                        <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Dùng cho Upload tài liệu và Sao lưu tự động CSDL & Mã nguồn.</p>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={handleTestDrive} disabled={testingDrive} className="btn" style={{ background: '#dbeafe', color: '#1d4ed8', border: 'none', padding: '0.5rem 1rem', borderRadius: '0.5rem', fontWeight: 600, fontSize: '0.875rem' }}>
                          {testingDrive ? 'Đang kiểm tra...' : 'Kiểm tra kết nối'}
                        </button>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 gap-6 mb-8">
                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Folder ID (ID Thư mục)</label>
                        <input type="text" value={settings.googleDriveFolderId} onChange={e => handleSettingChange('googleDriveFolderId', e.target.value)} style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.875rem' }} placeholder="1A2B3C..." />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Service Account JSON</label>
                        <textarea value={settings.googleDriveServiceJson} onChange={e => handleSettingChange('googleDriveServiceJson', e.target.value)} rows={6} style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.875rem', fontFamily: 'monospace' }} placeholder='{ "type": "service_account", ... }' />
                      </div>
                    </div>

                    {/* KHU VỰC SAO LƯU DATABASE & SOURCE CODE TRỰC TIẾP LÊN DRIVE */}
                    <div style={{ marginTop: '2rem', padding: '1.5rem', borderRadius: '0.75rem', border: '1px solid #bfdbfe', background: '#eff6ff' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
                        <div>
                          <h4 style={{ fontSize: '1rem', fontWeight: 700, color: '#1e40af', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span>☁️</span> Sao Lưu Mã Nguồn & CSDL Lên Google Drive
                          </h4>
                          <p style={{ fontSize: '0.8125rem', color: '#3b82f6', marginTop: '0.25rem' }}>
                            Tự động sao lưu và xóa tệp tạm ngay trên VPS. <strong>Tuyệt đối không lưu bản sao lưu ở VPS</strong> để tiết kiệm 100% dung lượng ổ cứng.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleRunDriveBackup}
                          disabled={performingBackup}
                          className="btn"
                          style={{
                            background: '#2563eb',
                            color: '#ffffff',
                            border: 'none',
                            padding: '0.625rem 1.25rem',
                            borderRadius: '0.5rem',
                            fontWeight: 700,
                            fontSize: '0.875rem',
                            boxShadow: '0 2px 4px rgba(37,99,235,0.3)',
                            cursor: performingBackup ? 'not-allowed' : 'pointer'
                          }}
                        >
                          {performingBackup ? '⏳ Đang Sao Lưu Lên Drive...' : '🚀 Sao Lưu Ngay Bây Giờ'}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                        <div style={{ background: '#ffffff', padding: '1rem', borderRadius: '0.5rem', border: '1px solid #dbeafe' }}>
                          <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#1e3a8a', marginBottom: '0.5rem' }}>
                            Chu kỳ sao lưu tự động
                          </label>
                          <select
                            value={backupSchedule}
                            onChange={e => setBackupSchedule(e.target.value as any)}
                            style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #cbd5e1', outline: 'none', fontSize: '0.875rem' }}
                          >
                            <option value="daily">Hàng ngày (02:00 Sáng mỗi ngày)</option>
                            <option value="weekly">Hàng tuần (02:00 Sáng Thứ Hai)</option>
                            <option value="monthly">Hàng tháng (02:00 Sáng ngày 1 hàng tháng)</option>
                            <option value="yearly">Hàng năm (02:00 Sáng ngày 1/1 hàng năm)</option>
                          </select>
                        </div>

                        <div style={{ background: '#ffffff', padding: '1rem', borderRadius: '0.5rem', border: '1px solid #dbeafe' }}>
                          <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#1e3a8a', marginBottom: '0.5rem' }}>
                            Số bản mới nhất giữ lại trên Drive
                          </label>
                          <select
                            value={backupKeepCount}
                            onChange={e => setBackupKeepCount(Number(e.target.value))}
                            style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #cbd5e1', outline: 'none', fontSize: '0.875rem' }}
                          >
                            <option value={5}>5 bản sao lưu gần nhất</option>
                            <option value={10}>10 bản sao lưu gần nhất (Khuyên dùng)</option>
                            <option value={15}>15 bản sao lưu gần nhất</option>
                            <option value={20}>20 bản sao lưu gần nhất</option>
                          </select>
                        </div>

                        <div style={{ background: '#ffffff', padding: '1rem', borderRadius: '0.5rem', border: '1px solid #dbeafe', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            onClick={handleSaveBackupSchedule}
                            disabled={updatingSchedule}
                            className="btn"
                            style={{
                              width: '100%',
                              padding: '0.5rem 1rem',
                              borderRadius: '0.375rem',
                              border: '1px solid #2563eb',
                              background: '#ffffff',
                              color: '#2563eb',
                              fontWeight: 600,
                              fontSize: '0.875rem',
                              cursor: 'pointer'
                            }}
                          >
                            {updatingSchedule ? 'Đang lưu...' : 'Lưu Lịch Trình Tự Động'}
                          </button>
                        </div>
                      </div>

                      {lastBackupInfo && (
                        <div style={{ marginBottom: '1.25rem', padding: '0.75rem 1rem', borderRadius: '0.5rem', background: '#dcfce7', border: '1px solid #86efac', fontSize: '0.8125rem', color: '#166534' }}>
                          <strong>✓ Lần sao lưu gần nhất:</strong> {new Date(lastBackupInfo.time).toLocaleString('vi-VN')} ({lastBackupInfo.frequencyTag})
                          <br />- <strong>CSDL:</strong> {lastBackupInfo.dbFileName} | <strong>Mã nguồn:</strong> {lastBackupInfo.srcFileName}
                          {lastBackupInfo.purgedCount > 0 && ` | Đã tự động dọn dẹp ${lastBackupInfo.purgedCount} bản cũ vượt quá hạn mức.`}
                        </div>
                      )}

                      {/* DANH SÁCH BẢN SAO LƯU TRÊN GOOGLE DRIVE */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                          <span style={{ fontWeight: 600, fontSize: '0.875rem', color: '#1e3a8a' }}>
                            Danh sách tệp sao lưu trên Google Drive ({driveBackups.length} tệp):
                          </span>
                          <button
                            type="button"
                            onClick={fetchDriveBackups}
                            disabled={loadingDriveBackups}
                            style={{ background: 'none', border: 'none', color: '#2563eb', fontSize: '0.8125rem', cursor: 'pointer', textDecoration: 'underline' }}
                          >
                            {loadingDriveBackups ? 'Đang tải...' : 'Làm mới danh sách'}
                          </button>
                        </div>

                        {loadingDriveBackups ? (
                          <div style={{ padding: '1rem', textAlign: 'center', color: '#64748b', fontSize: '0.875rem' }}>Đang nạp dữ liệu từ Google Drive...</div>
                        ) : driveBackups.length === 0 ? (
                          <div style={{ padding: '1rem', textAlign: 'center', background: '#ffffff', borderRadius: '0.375rem', border: '1px dashed #cbd5e1', color: '#64748b', fontSize: '0.875rem' }}>
                            Chưa có tệp sao lưu nào trong thư mục Google Drive này. Hãy bấm "Sao Lưu Ngay Bây Giờ" để tạo bản đầu tiên.
                          </div>
                        ) : (
                          <div style={{ maxHeight: '240px', overflowY: 'auto', background: '#ffffff', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}>
                            <table style={{ width: '100%', fontSize: '0.8125rem', borderCollapse: 'collapse' }}>
                              <thead>
                                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', textAlign: 'left' }}>
                                  <th style={{ padding: '0.5rem 0.75rem' }}>Tên tệp</th>
                                  <th style={{ padding: '0.5rem 0.75rem' }}>Dung lượng</th>
                                  <th style={{ padding: '0.5rem 0.75rem' }}>Thời gian tạo</th>
                                  <th style={{ padding: '0.5rem 0.75rem', textAlign: 'right' }}>Thao tác</th>
                                </tr>
                              </thead>
                              <tbody>
                                {driveBackups.map((f: any) => (
                                  <tr key={f.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                    <td style={{ padding: '0.5rem 0.75rem', fontWeight: 500 }}>
                                      {f.name.startsWith('db_') ? '🗄️ ' : '📦 '}
                                      {f.name}
                                    </td>
                                    <td style={{ padding: '0.5rem 0.75rem', color: '#64748b' }}>
                                      {f.size ? (Number(f.size) / (1024 * 1024)).toFixed(2) + ' MB' : '--'}
                                    </td>
                                    <td style={{ padding: '0.5rem 0.75rem', color: '#64748b' }}>
                                      {new Date(f.createdTime).toLocaleString('vi-VN')}
                                    </td>
                                    <td style={{ padding: '0.5rem 0.75rem', textAlign: 'right', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', alignItems: 'center' }}>
                                      {f.webViewLink && (
                                        <a
                                          href={f.webViewLink}
                                          target="_blank"
                                          rel="noreferrer"
                                          style={{ color: '#2563eb', textDecoration: 'none', fontWeight: 600 }}
                                        >
                                          Mở Drive ↗
                                        </a>
                                      )}
                                      {f.name.startsWith('db_') && (
                                        <button
                                          type="button"
                                          onClick={() => handleRestoreFromDrive(f)}
                                          disabled={restoringBackupId === f.id}
                                          style={{
                                            padding: '0.25rem 0.5rem',
                                            borderRadius: '0.25rem',
                                            background: '#fef2f2',
                                            color: '#dc2626',
                                            border: '1px solid #fecaca',
                                            fontSize: '0.75rem',
                                            fontWeight: 600,
                                            cursor: restoringBackupId === f.id ? 'not-allowed' : 'pointer'
                                          }}
                                        >
                                          {restoringBackupId === f.id ? 'Đang nạp...' : 'Khôi phục'}
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  )}

                  {/* SMTP Section */}
                  {activeSettingsTab === 'email' && (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                      <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--primary)' }}>Cấu hình Email (SMTP Gmail)</h3>
                      <button type="button" onClick={handleTestSmtp} disabled={testingSmtp} className="btn" style={{ background: '#dbeafe', color: '#1d4ed8', border: 'none', padding: '0.5rem 1rem', borderRadius: '0.5rem', fontWeight: 600, fontSize: '0.875rem' }}>
                        {testingSmtp ? 'Đang gửi mail...' : 'Gửi Test Mail'}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Máy chủ SMTP (Host)</label>
                        <input type="text" value={settings.smtpHost} onChange={e => handleSettingChange('smtpHost', e.target.value)} style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.875rem' }} placeholder="smtp.gmail.com" />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Cổng (Port)</label>
                        <input type="text" value={settings.smtpPort} onChange={e => handleSettingChange('smtpPort', e.target.value)} style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.875rem' }} placeholder="465 hoặc 587" />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Email đăng nhập (Username)</label>
                        <input type="email" value={settings.smtpUser} onChange={e => handleSettingChange('smtpUser', e.target.value)} style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.875rem' }} placeholder="email@gmail.com" />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Mật khẩu ứng dụng (Password)</label>
                        <input type="password" value={settings.smtpPass} onChange={e => handleSettingChange('smtpPass', e.target.value)} style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.875rem' }} placeholder="Mật khẩu ứng dụng Gmail 16 số" />
                      </div>
                      <div className="md:col-span-2">
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                          Email nhận thông báo Admin khi có người đăng ký mới (Tùy chọn)
                        </label>
                        <input 
                          type="text" 
                          value={settings.adminNotificationEmail} 
                          onChange={e => handleSettingChange('adminNotificationEmail', e.target.value)} 
                          style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.875rem' }} 
                          placeholder="Mặc định gửi cho tất cả Admin. Nhập thêm email phụ phân cách bằng dấu phẩy (,)" 
                        />
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                          Khi có thành viên mới kích hoạt tài khoản qua Google hoặc Đăng ký thông thường, hệ thống sẽ tự động gửi email thông báo chi tiết đến danh sách này.
                        </div>
                      </div>
                    </div>
                  </div>
                  )}

                  {/* Gemini AI Section */}
                  {activeSettingsTab === 'gemini' && (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                      <div>
                        <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--primary)', margin: 0 }}>Cấu hình Google Gemini AI</h3>
                        <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          Sử dụng cho tính năng Tạo câu hỏi thi trắc nghiệm bằng AI, tự động đổi model khi gặp lỗi.
                        </p>
                      </div>
                      <button 
                        type="button" 
                        onClick={handleTestGemini} 
                        disabled={testingGemini} 
                        className="btn" 
                        style={{ background: '#dbeafe', color: '#1d4ed8', border: 'none', padding: '0.5rem 1rem', borderRadius: '0.5rem', fontWeight: 600, fontSize: '0.875rem' }}
                      >
                        {testingGemini ? 'Đang kiểm tra...' : 'Kiểm tra kết nối'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                          Google Gemini API Key *
                        </label>
                        <input 
                          type="password" 
                          value={settings.geminiApiKey} 
                          onChange={e => handleSettingChange('geminiApiKey', e.target.value)} 
                          style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.875rem' }} 
                          placeholder="AIzaSy..." 
                        />
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.35rem' }}>
                          Lấy khóa API miễn phí từ <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', textDecoration: 'underline' }}>Google AI Studio</a>.
                        </span>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                          Chiến lược Model AI
                        </label>
                        <select
                          value={settings.geminiCustomModel || 'auto'}
                          onChange={e => handleSettingChange('geminiCustomModel', e.target.value)}
                          style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.875rem' }}
                        >
                          <option value="auto">Tự động chọn model mới nhất & xoay vòng khi lỗi (Khuyên dùng)</option>
                          <option value="gemini-3.8-flash">Ưu tiên Gemini 3.8 Flash (Thế hệ mới nhất)</option>
                          <option value="gemini-3.0-flash">Ưu tiên Gemini 3.0 Flash</option>
                          <option value="gemini-2.5-flash">Ưu tiên Gemini 2.5 Flash</option>
                          <option value="gemini-2.0-flash">Ưu tiên Gemini 2.0 Flash</option>
                          <option value="gemini-1.5-flash">Ưu tiên Gemini 1.5 Flash</option>
                          <option value="gemini-1.5-flash-8b">Ưu tiên Gemini 1.5 Flash 8B</option>
                          <option value="gemini-1.5-pro">Ưu tiên Gemini 1.5 Pro</option>
                        </select>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.35rem' }}>
                          Hệ thống sẽ tự động quét danh sách model được Google hỗ trợ cho API Key này và tự xoay vòng thử các model khác khi gặp lỗi đến khi có kết quả.
                        </span>
                      </div>
                    </div>
                  </div>
                  )}

                  {/* Payment & Bank Pricing Section */}
                  {activeSettingsTab === 'payment' && (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
                      <Crown size={20} className="text-primary" />
                      <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--primary)', margin: 0 }}>
                        Cấu hình Tài Khoản Ngân Hàng Nhận Chuyển Khoản & Bảng Giá
                      </h3>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.5rem', lineHeight: 1.5 }}>
                      Các thông tin này sẽ được dùng để tự động tạo mã <strong>VietQR</strong> chuẩn xác khi người dùng chọn gia hạn thời gian sử dụng.
                    </p>

                    {/* Thông tin ngân hàng */}
                    <h4 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '1rem' }}>
                      1. Thông Tin Tài Khoản Ngân Hàng
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                          Mã Ngân Hàng (Bank BIN / ID) *
                        </label>
                        <input 
                          type="text" 
                          value={settings.bankId} 
                          onChange={e => handleSettingChange('bankId', e.target.value.toUpperCase())} 
                          style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.875rem' }} 
                          placeholder="Ví dụ: MB, VCB, TCB, ACB, VPB, TPB..." 
                          required
                        />
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.25rem' }}>
                          Tên viết tắt ngân hàng theo chuẩn VietQR (MB, VCB, ACB...)
                        </span>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                          Số Tài Khoản Ngân Hàng *
                        </label>
                        <input 
                          type="text" 
                          value={settings.bankAccountNo} 
                          onChange={e => handleSettingChange('bankAccountNo', e.target.value)} 
                          style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.875rem' }} 
                          placeholder="Nhập số tài khoản..." 
                          required
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                          Tên Chủ Tài Khoản (Không dấu) *
                        </label>
                        <input 
                          type="text" 
                          value={settings.bankAccountName} 
                          onChange={e => handleSettingChange('bankAccountName', e.target.value.toUpperCase())} 
                          style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.875rem' }} 
                          placeholder="Ví dụ: NGUYEN VAN A" 
                          required
                        />
                      </div>
                    </div>

                    {/* Bảng giá các gói gia hạn */}
                    <h4 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '1rem' }}>
                      2. Cấu Hình Giá Các Gói Sử Dụng (VNĐ)
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                      <div style={{ background: 'var(--bg-secondary)', padding: '1rem', borderRadius: '0.5rem', border: '1px solid var(--border)' }}>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                          Gói 90 Ngày (3 Tháng)
                        </label>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>Thử nghiệm ngắn hạn</p>
                        <input 
                          type="number" 
                          value={settings.price_90d} 
                          onChange={e => handleSettingChange('price_90d', e.target.value)} 
                          style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '0.4rem', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.9rem', fontWeight: 700 }} 
                          placeholder="99000" 
                        />
                      </div>

                      <div style={{ background: 'var(--bg-secondary)', padding: '1rem', borderRadius: '0.5rem', border: '1px solid var(--border)' }}>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                          Gói 180 Ngày (6 Tháng)
                        </label>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>Gói 1 học kỳ</p>
                        <input 
                          type="number" 
                          value={settings.price_180d} 
                          onChange={e => handleSettingChange('price_180d', e.target.value)} 
                          style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '0.4rem', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.9rem', fontWeight: 700 }} 
                          placeholder="180000" 
                        />
                      </div>

                      <div style={{ background: 'var(--bg-secondary)', padding: '1rem', borderRadius: '0.5rem', border: '2px solid #818cf8' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                          <label style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                            Gói 365 Ngày (1 Năm)
                          </label>
                          <span style={{ fontSize: '0.7rem', background: '#e0e7ff', color: '#4338ca', padding: '0.1rem 0.4rem', borderRadius: '999px', fontWeight: 700 }}>Phổ biến</span>
                        </div>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>Gói trọn vẹn 1 năm học</p>
                        <input 
                          type="number" 
                          value={settings.price_365d} 
                          onChange={e => handleSettingChange('price_365d', e.target.value)} 
                          style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '0.4rem', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.9rem', fontWeight: 700 }} 
                          placeholder="299000" 
                        />
                      </div>

                      <div style={{ background: 'var(--bg-secondary)', padding: '1rem', borderRadius: '0.5rem', border: '2px solid #34d399' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                          <label style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                            Gói Vĩnh Viễn (Lifetime)
                          </label>
                          <span style={{ fontSize: '0.7rem', background: '#d1fae5', color: '#065f46', padding: '0.1rem 0.4rem', borderRadius: '999px', fontWeight: 700 }}>VIP</span>
                        </div>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>Trọn đời, cập nhật miễn phí</p>
                        <input 
                          type="number" 
                          value={settings.price_lifetime} 
                          onChange={e => handleSettingChange('price_lifetime', e.target.value)} 
                          style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '0.4rem', border: '1px solid var(--border)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '0.9rem', fontWeight: 700 }} 
                          placeholder="699000" 
                        />
                      </div>
                    </div>
                  </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
                    <button type="submit" disabled={savingSettings} className="btn btn-primary" style={{ padding: '0.75rem 2rem', fontSize: '1rem', fontWeight: 600, borderRadius: '0.5rem' }}>
                      {savingSettings ? 'Đang lưu...' : 'Lưu Cấu Hình'}
                    </button>
                  </div>

                </form>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  </div>
</div>
  );
}
