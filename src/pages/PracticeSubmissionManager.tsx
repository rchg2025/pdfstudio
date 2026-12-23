import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  Check,
  CalendarClock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileArchive,
  FileText,
  FolderOpen,
  FolderUp,
  HardDrive,
  Loader2,
  Lock,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Trash2,
  Unlock,
  User,
  Users,
  X,
} from 'lucide-react';
import './PracticeSubmissionManager.css';

interface AssignmentItem {
  id: string;
  shareCode: string;
  title: string;
  className: string | null;
  description: string | null;
  driveFolderId: string | null;
  isOpen: boolean;
  startsAt: string | null;
  endsAt: string | null;
  allowMultipleFiles: boolean;
  maxFileSizeMb: number;
  createdAt: string;
  _count?: { submissions: number };
}

function dateTimeLocalToIso(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

function isoToDateTimeLocal(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function formatAssignmentTime(value: string): string {
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value));
}

function getAssignmentStatus(item: AssignmentItem): 'open' | 'upcoming' | 'expired' | 'closed' {
  const now = Date.now();
  if (!item.isOpen) return 'closed';
  if (item.startsAt && new Date(item.startsAt).getTime() > now) return 'upcoming';
  if (item.endsAt && new Date(item.endsAt).getTime() < now) return 'expired';
  return 'open';
}

function assignmentIsCurrentlyOpen(item: AssignmentItem): boolean {
  return getAssignmentStatus(item) === 'open';
}

interface SubmissionFileItem {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  driveFileId: string;
  driveViewUrl: string;
}

interface SubmissionItem {
  id: string;
  assignmentId: string;
  studentName: string;
  className: string;
  submitType: 'INDIVIDUAL' | 'GROUP';
  groupMembers: string | null;
  description: string | null;
  createdAt: string;
  files: SubmissionFileItem[];
  assignment?: {
    id: string;
    title: string;
    shareCode: string;
  };
}

interface ComboOption {
  value: string;
  label: string;
  subLabel?: string;
  count?: number;
}

function normalizeVietnamese(str: string): string {
  return (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isPreviewableFile(file: SubmissionFileItem): boolean {
  const mime = (file.mimeType || '').toLowerCase();
  const name = (file.fileName || '').toLowerCase();
  if (
    mime.startsWith('image/') ||
    mime === 'application/pdf' ||
    mime.startsWith('video/') ||
    mime.startsWith('audio/') ||
    mime.startsWith('text/')
  ) {
    return true;
  }
  return /\.(png|jpe?g|gif|webp|svg|pdf|mp4|webm|mp3|wav|ogg|txt|md|json|csv|html|css|js|ts|py|java|cpp|c|doc|docx|xls|xlsx|ppt|pptx)$/i.test(
    name
  );
}

function getPreviewKind(file: SubmissionFileItem): 'image' | 'pdf' | 'video' | 'audio' | 'text' | 'office' {
  const mime = (file.mimeType || '').toLowerCase();
  const name = (file.fileName || '').toLowerCase();
  if (mime.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg)$/i.test(name)) return 'image';
  if (mime === 'application/pdf' || name.endsWith('.pdf')) return 'pdf';
  if (mime.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(name)) return 'video';
  if (mime.startsWith('audio/') || /\.(mp3|wav|ogg|m4a)$/i.test(name)) return 'audio';
  if (/\.(doc|docx|xls|xlsx|ppt|pptx)$/i.test(name)) return 'office';
  return 'text';
}

const SearchableSelect: React.FC<{
  value: string;
  onChange: (val: string) => void;
  options: ComboOption[];
  placeholder: string;
  searchPlaceholder?: string;
}> = ({ value, onChange, options, placeholder, searchPlaceholder = 'Tìm nhanh...' }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const filteredOptions = useMemo(() => {
    const norm = normalizeVietnamese(query.trim());
    if (!norm) return options;
    return options.filter((opt) =>
      normalizeVietnamese(`${opt.label} ${opt.subLabel || ''}`).includes(norm)
    );
  }, [options, query]);

  const selected = options.find((o) => o.value === value);

  return (
    <div className="psm-combo" ref={wrapRef}>
      <button
        type="button"
        className={`psm-combo-trigger ${open ? 'open' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="psm-combo-trigger-text">{selected?.label || placeholder}</span>
        <ChevronDown
          size={15}
          color="#64748b"
          style={{
            flexShrink: 0,
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.16s ease',
          }}
        />
      </button>

      {open && (
        <div className="psm-combo-menu">
          <div className="psm-combo-search-box">
            <Search
              size={14}
              color="#64748b"
              style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              ref={inputRef}
              type="text"
              className="psm-combo-search-input"
              placeholder={searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="psm-combo-list">
            {filteredOptions.length === 0 ? (
              <div style={{ padding: '0.75rem', textAlign: 'center', fontSize: '0.82rem', color: '#94a3b8' }}>
                Không có lựa chọn phù hợp
              </div>
            ) : (
              filteredOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`psm-combo-option ${opt.value === value ? 'active' : ''}`}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {opt.label}
                    </div>
                    {opt.subLabel && (
                      <div style={{ fontSize: '0.73rem', color: '#64748b' }}>{opt.subLabel}</div>
                    )}
                  </div>
                  {typeof opt.count === 'number' && (
                    <span className="psm-combo-count">{opt.count}</span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const PracticeSubmissionManager: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = localStorage.getItem('token') || '';

  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>(
    searchParams.get('assignmentId') || 'ALL'
  );
  const [searchText, setSearchText] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'INDIVIDUAL' | 'GROUP'>('ALL');
  const [dateFilter, setDateFilter] = useState<'ALL' | 'TODAY' | '7DAYS'>('ALL');

  // Pagination state
  const [assignPage, setAssignPage] = useState(1);
  const assignPageSize = 6;
  const [subPage, setSubPage] = useState(1);
  const [subPageSize, setSubPageSize] = useState(10);

  const [selectedSubmissionIds, setSelectedSubmissionIds] = useState<string[]>([]);
  const [zipping, setZipping] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newClass, setNewClass] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newStartsAt, setNewStartsAt] = useState('');
  const [newEndsAt, setNewEndsAt] = useState('');
  const [newMaxSizeMb, setNewMaxSizeMb] = useState<number>(100);
  const [creating, setCreating] = useState(false);
  const [scheduleItem, setScheduleItem] = useState<AssignmentItem | null>(null);
  const [scheduleStartsAt, setScheduleStartsAt] = useState('');
  const [scheduleEndsAt, setScheduleEndsAt] = useState('');
  const [savingSchedule, setSavingSchedule] = useState(false);

  const [qrModal, setQrModal] = useState<{ title: string; url: string; dataUrl: string } | null>(null);

  const [previewFile, setPreviewFile] = useState<SubmissionFileItem | null>(null);
  const [previewTextContent, setPreviewTextContent] = useState<string>('');
  const [loadingTextPreview, setLoadingTextPreview] = useState(false);

  const authHeaders = useMemo(
    () => ({
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    }),
    [token]
  );

  const fetchAll = async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const [assignRes, subRes] = await Promise.all([
        fetch('/api/practice-submissions?action=list-assignments', { headers: authHeaders }),
        fetch('/api/practice-submissions?action=list-submissions', { headers: authHeaders }),
      ]);
      const assignData = await assignRes.json();
      const subData = await subRes.json();
      if (!assignRes.ok) throw new Error(assignData.message || 'Không tải được đợt nộp bài');
      if (!subRes.ok) throw new Error(subData.message || 'Không tải được danh sách bài nộp');

      setAssignments(assignData.assignments || []);
      setSubmissions(subData.submissions || []);
    } catch (err: any) {
      setErrorMsg(err.message || 'Lỗi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const totalFilesCount = useMemo(
    () => submissions.reduce((sum, s) => sum + (s.files?.length || 0), 0),
    [submissions]
  );
  const openAssignmentsCount = useMemo(
    () => assignments.filter(assignmentIsCurrentlyOpen).length,
    [assignments]
  );

  const classCounts = useMemo(() => {
    const map = new Map<string, number>();
    submissions.forEach((s) => {
      const cls = s.className?.trim();
      if (cls) map.set(cls, (map.get(cls) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0], 'vi'));
  }, [submissions]);

  const assignmentComboOptions: ComboOption[] = useMemo(
    () => [
      { value: 'ALL', label: 'Tất cả đợt nộp bài', count: submissions.length },
      ...assignments.map((a) => ({
        value: a.id,
        label: a.title,
        subLabel: `Mã: ${a.shareCode}${a.className ? ` • Đơn vị / Nhóm ${a.className}` : ''}`,
        count: a._count?.submissions ?? 0,
      })),
    ],
    [assignments, submissions.length]
  );

  const classComboOptions: ComboOption[] = useMemo(
    () => [
      { value: 'ALL', label: 'Tất cả đơn vị / nhóm', count: submissions.length },
      ...classCounts.map(([cls, count]) => ({
        value: cls,
        label: cls,
        count,
      })),
    ],
    [classCounts, submissions.length]
  );

  const typeComboOptions: ComboOption[] = useMemo(
    () => [
      { value: 'ALL', label: 'Cá nhân & Nhóm', count: submissions.length },
      {
        value: 'INDIVIDUAL',
        label: 'Chỉ Cá nhân',
        count: submissions.filter((s) => s.submitType === 'INDIVIDUAL').length,
      },
      {
        value: 'GROUP',
        label: 'Chỉ Nhóm',
        count: submissions.filter((s) => s.submitType === 'GROUP').length,
      },
    ],
    [submissions]
  );

  const dateComboOptions: ComboOption[] = useMemo(
    () => [
      { value: 'ALL', label: 'Mọi thời gian' },
      { value: 'TODAY', label: 'Hôm nay' },
      { value: '7DAYS', label: '7 ngày gần đây' },
    ],
    []
  );

  const filteredSubmissions = useMemo(() => {
    const query = normalizeVietnamese(searchText.trim());
    const now = Date.now();
    const todayStr = new Date().toDateString();

    return submissions.filter((sub) => {
      if (selectedAssignmentId !== 'ALL' && sub.assignmentId !== selectedAssignmentId) {
        return false;
      }
      if (classFilter !== 'ALL' && sub.className.trim() !== classFilter) {
        return false;
      }
      if (typeFilter !== 'ALL' && sub.submitType !== typeFilter) {
        return false;
      }
      if (dateFilter === 'TODAY') {
        if (new Date(sub.createdAt).toDateString() !== todayStr) return false;
      } else if (dateFilter === '7DAYS') {
        if (now - new Date(sub.createdAt).getTime() > 7 * 24 * 60 * 60 * 1000) return false;
      }

      if (query) {
        const parsedMembers = (() => {
          try {
            return sub.groupMembers ? (JSON.parse(sub.groupMembers) as string[]).join(' ') : '';
          } catch {
            return sub.groupMembers || '';
          }
        })();
        const fileNames = sub.files.map((f) => f.fileName).join(' ');
        const haystack = normalizeVietnamese(
          `${sub.studentName} ${sub.className} ${parsedMembers} ${sub.description || ''} ${fileNames} ${sub.assignment?.title || ''}`
        );
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [submissions, selectedAssignmentId, classFilter, typeFilter, dateFilter, searchText]);

  // Reset trang bài nộp về 1 khi thay đổi bộ lọc
  useEffect(() => {
    setSubPage(1);
  }, [selectedAssignmentId, classFilter, typeFilter, dateFilter, searchText, subPageSize]);

  const assignTotalPages = Math.max(1, Math.ceil(assignments.length / assignPageSize));
  const safeAssignPage = Math.min(assignPage, assignTotalPages);
  const pagedAssignments = useMemo(() => {
    const start = (safeAssignPage - 1) * assignPageSize;
    return assignments.slice(start, start + assignPageSize);
  }, [assignments, safeAssignPage]);

  const subTotalPages = Math.max(1, Math.ceil(filteredSubmissions.length / subPageSize));
  const safeSubPage = Math.min(subPage, subTotalPages);
  const pagedSubmissions = useMemo(() => {
    const start = (safeSubPage - 1) * subPageSize;
    return filteredSubmissions.slice(start, start + subPageSize);
  }, [filteredSubmissions, safeSubPage, subPageSize]);

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      setCreating(true);
      const res = await fetch('/api/practice-submissions?action=create-assignment', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          title: newTitle.trim(),
          className: newClass.trim(),
          description: newDesc.trim(),
          maxFileSizeMb: newMaxSizeMb,
          startsAt: dateTimeLocalToIso(newStartsAt),
          endsAt: dateTimeLocalToIso(newEndsAt),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Không tạo được đợt nộp bài');
      setAssignments((prev) => [data.assignment, ...prev]);
      setSelectedAssignmentId(data.assignment.id);
      setCreateOpen(false);
      setNewTitle('');
      setNewClass('');
      setNewDesc('');
      setNewStartsAt('');
      setNewEndsAt('');
    } catch (err: any) {
      alert(err.message || 'Lỗi tạo đợt nộp bài');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleOpen = async (item: AssignmentItem, e: React.MouseEvent) => {
    e.stopPropagation();
    const res = await fetch('/api/practice-submissions?action=update-assignment', {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ id: item.id, isOpen: !item.isOpen }),
    });
    const data = await res.json();
    if (res.ok && data.assignment) {
      setAssignments((prev) => prev.map((a) => (a.id === item.id ? data.assignment : a)));
    }
  };

  const openScheduleEditor = (item: AssignmentItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setScheduleItem(item);
    setScheduleStartsAt(isoToDateTimeLocal(item.startsAt));
    setScheduleEndsAt(isoToDateTimeLocal(item.endsAt));
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleItem) return;
    try {
      setSavingSchedule(true);
      const res = await fetch('/api/practice-submissions?action=update-assignment', {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({
          id: scheduleItem.id,
          startsAt: dateTimeLocalToIso(scheduleStartsAt),
          endsAt: dateTimeLocalToIso(scheduleEndsAt),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Không cập nhật được thời gian.');
      setAssignments((prev) => prev.map((item) => item.id === scheduleItem.id ? data.assignment : item));
      setScheduleItem(null);
    } catch (err: any) {
      alert(err.message || 'Lỗi cập nhật thời gian.');
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleDeleteAssignment = async (item: AssignmentItem, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Xóa đợt nộp "${item.title}" và toàn bộ bài nộp bên trong?`)) return;
    const res = await fetch(`/api/practice-submissions?action=delete-assignment&id=${encodeURIComponent(item.id)}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (res.ok) {
      setAssignments((prev) => prev.filter((a) => a.id !== item.id));
      setSubmissions((prev) => prev.filter((s) => s.assignmentId !== item.id));
      if (selectedAssignmentId === item.id) setSelectedAssignmentId('ALL');
    }
  };

  const handleDeleteSubmission = async (sub: SubmissionItem) => {
    if (!window.confirm(`Xóa bài nộp của "${sub.studentName}"? Tệp trên Google Drive cũng sẽ được gỡ bỏ.`)) return;
    const res = await fetch(`/api/practice-submissions?action=delete-submission&id=${encodeURIComponent(sub.id)}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (res.ok) {
      setSubmissions((prev) => prev.filter((s) => s.id !== sub.id));
      setSelectedSubmissionIds((prev) => prev.filter((id) => id !== sub.id));
    }
  };

  const handleCopyShareLink = (shareCode: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/nop-bai/${shareCode}`;
    navigator.clipboard.writeText(url);
    setCopiedCode(shareCode);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleOpenQr = async (item: AssignmentItem, e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/nop-bai/${item.shareCode}`;
    const dataUrl = await QRCode.toDataURL(url, { width: 280, margin: 2 });
    setQrModal({ title: item.title, url, dataUrl });
  };

  const handleDownloadZip = async (submissionIds: string[], customName?: string) => {
    if (submissionIds.length === 0) return;
    try {
      setZipping(true);
      const res = await fetch('/api/practice-submissions?action=download-zip', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          submissionIds,
          zipName: customName || `bai-nop-thuc-hanh-${Date.now()}.zip`,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Không thể tạo file nén .zip');
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = customName || `bai-nop-thuc-hanh-${Date.now()}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } catch (err: any) {
      alert(err.message || 'Lỗi tải file nén');
    } finally {
      setZipping(false);
    }
  };

  const openPreviewModal = async (file: SubmissionFileItem) => {
    setPreviewFile(file);
    setPreviewTextContent('');
    if (getPreviewKind(file) === 'text') {
      try {
        setLoadingTextPreview(true);
        const res = await fetch(
          `/api/practice-submissions?action=preview-file&fileId=${encodeURIComponent(file.id)}&token=${encodeURIComponent(token)}`
        );
        const text = await res.text();
        setPreviewTextContent(text);
      } catch {
        setPreviewTextContent('Không thể đọc nội dung tệp văn bản này.');
      } finally {
        setLoadingTextPreview(false);
      }
    }
  };

  const toggleSelectAllFiltered = () => {
    if (selectedSubmissionIds.length === filteredSubmissions.length && filteredSubmissions.length > 0) {
      setSelectedSubmissionIds([]);
    } else {
      setSelectedSubmissionIds(filteredSubmissions.map((s) => s.id));
    }
  };

  const renderFileChips = (sub: SubmissionItem) => (
    <>
      {sub.files.map((file) => {
        const downloadUrl = `/api/practice-submissions?action=download-file&fileId=${encodeURIComponent(file.id)}&token=${encodeURIComponent(token)}`;
        return (
          <div key={file.id} className="psm-file-chip">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', minWidth: 0 }}>
              <FileText size={14} color="#2563eb" style={{ flexShrink: 0 }} />
              <span
                title={file.fileName}
                style={{ fontWeight: 600, fontSize: '0.8rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '210px' }}
              >
                {file.fileName}
              </span>
              <span style={{ fontSize: '0.72rem', color: '#64748b', flexShrink: 0 }}>
                {formatBytes(file.fileSize)}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '0.3rem', flexShrink: 0 }}>
              {isPreviewableFile(file) && (
                <button
                  type="button"
                  className="psm-icon-action"
                  onClick={() => openPreviewModal(file)}
                  title="Xem trước tệp"
                >
                  <Eye size={13} />
                </button>
              )}
              <a
                href={downloadUrl}
                className="psm-icon-action"
                title="Tải xuống tệp"
                style={{ textDecoration: 'none' }}
              >
                <Download size={13} />
              </a>
            </div>
          </div>
        );
      })}
      {sub.files.length > 1 && (
        <button
          type="button"
          className="psm-icon-action"
          onClick={() => handleDownloadZip([sub.id], `${sub.studentName}-${sub.className}.zip`)}
          style={{ marginTop: '0.2rem', color: '#2563eb', borderColor: '#bfdbfe', background: '#eff6ff' }}
        >
          <FileArchive size={13} />
          <span>Tải trọn bộ ({sub.files.length} file .zip)</span>
        </button>
      )}
    </>
  );

  const renderPagination = (
    currentPage: number,
    totalPages: number,
    totalItems: number,
    pageSize: number,
    onPageChange: (p: number) => void,
    unitLabel: string,
    standalone = false,
    onPageSizeChange?: (size: number) => void
  ) => {
    if (totalItems === 0) return null;
    const startIdx = (currentPage - 1) * pageSize + 1;
    const endIdx = Math.min(totalItems, currentPage * pageSize);

    const pageNumbers: number[] = [];
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);
    for (let p = startPage; p <= endPage; p++) pageNumbers.push(p);

    return (
      <div className={`psm-pagination ${standalone ? 'standalone' : ''}`}>
        <div className="psm-page-info">
          Hiển thị <strong>{startIdx}–{endIdx}</strong> / <strong>{totalItems}</strong> {unitLabel}
        </div>
        <div className="psm-page-controls">
          {onPageSizeChange && (
            <select
              className="psm-select"
              style={{ width: 'auto', padding: '0.32rem 0.55rem', fontSize: '0.8rem', marginRight: '0.35rem' }}
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              aria-label="Số dòng mỗi trang"
            >
              <option value={10}>10 / trang</option>
              <option value={20}>20 / trang</option>
              <option value={50}>50 / trang</option>
            </select>
          )}
          <button
            type="button"
            className="psm-page-btn"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            aria-label="Trang trước"
          >
            <ChevronLeft size={15} />
          </button>
          {pageNumbers.map((p) => (
            <button
              key={p}
              type="button"
              className={`psm-page-btn ${p === currentPage ? 'active' : ''}`}
              onClick={() => onPageChange(p)}
            >
              {p}
            </button>
          ))}
          <button
            type="button"
            className="psm-page-btn"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            aria-label="Trang sau"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="psm-page">
      <div className="psm-header">
        <div>
          <h1 className="psm-title">
            <FolderUp size={28} color="#2563eb" />
            Quản Lý Nộp Bài
          </h1>
          <p className="psm-subtitle">
            Tạo link nhận nội dung, lưu trữ tệp theo từng đợt trên Google Drive.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={fetchAll}>
            <RefreshCw size={15} /> Làm mới
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
            <Plus size={16} /> Tạo đợt nộp bài mới
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="psm-stats-grid">
        <div className="psm-stat-card">
          <div className="psm-stat-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
            <FolderOpen size={22} />
          </div>
          <div>
            <div className="psm-stat-value">{assignments.length}</div>
            <div className="psm-stat-label">Đợt nộp bài</div>
          </div>
        </div>
        <div className="psm-stat-card">
          <div className="psm-stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
            <Unlock size={22} />
          </div>
          <div>
            <div className="psm-stat-value">{openAssignmentsCount}</div>
            <div className="psm-stat-label">Đang mở nhận bài</div>
          </div>
        </div>
        <div className="psm-stat-card">
          <div className="psm-stat-icon" style={{ background: '#eef2ff', color: '#4f46e5' }}>
            <Users size={22} />
          </div>
          <div>
            <div className="psm-stat-value">{submissions.length}</div>
            <div className="psm-stat-label">Lượt gửi nội dung</div>
          </div>
        </div>
        <div className="psm-stat-card">
          <div className="psm-stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
            <HardDrive size={22} />
          </div>
          <div>
            <div className="psm-stat-value">{totalFilesCount}</div>
            <div className="psm-stat-label">Tệp trên Google Drive</div>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '0.85rem 1rem', borderRadius: '12px', marginBottom: '1rem', fontWeight: 600 }}>
          {errorMsg}
        </div>
      )}

      {/* Danh sách Đợt nộp bài */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#1e293b' }}>
          Các đợt nộp bài của bạn ({assignments.length})
        </h2>
        {selectedAssignmentId !== 'ALL' && (
          <button
            type="button"
            onClick={() => setSelectedAssignmentId('ALL')}
            style={{ background: 'none', border: 'none', color: '#2563eb', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}
          >
            Xem tất cả bài nộp →
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b' }}>
          <Loader2 className="animate-spin" size={28} style={{ margin: '0 auto 0.5rem' }} />
          Đang tải dữ liệu...
        </div>
      ) : assignments.length === 0 ? (
        <div className="psm-table-card" style={{ display: 'block', padding: '2.5rem 1.5rem', textAlign: 'center', marginBottom: '1.5rem' }}>
          <FolderUp size={42} color="#94a3b8" style={{ margin: '0 auto 0.75rem' }} />
          <h3 style={{ margin: '0 0 0.4rem', color: '#0f172a' }}>Bạn chưa tạo link nhận nội dung</h3>
          <p style={{ color: '#64748b', marginBottom: '1.2rem' }}>
            Tạo link và mã QR để mọi người gửi nội dung trực tiếp lên Google Drive.
          </p>
          <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
            <Plus size={16} /> Tạo đợt nộp bài đầu tiên
          </button>
        </div>
      ) : (
        <>
          <div className="psm-assignments-grid">
            {pagedAssignments.map((item) => {
            const isSelected = selectedAssignmentId === item.id;
            const shareUrl = `/nop-bai/${item.shareCode}`;
            const status = getAssignmentStatus(item);
            const statusText = {
              open: 'Đang mở',
              upcoming: 'Chưa bắt đầu',
              expired: 'Đã hết hạn',
              closed: 'Đã khóa',
            }[status];
            return (
              <div
                key={item.id}
                className={`psm-assign-card ${isSelected ? 'selected' : ''}`}
                onClick={() => setSelectedAssignmentId(isSelected ? 'ALL' : item.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.74rem', fontWeight: 800, padding: '0.2rem 0.55rem', borderRadius: '9999px', background: '#eff6ff', color: '#1d4ed8', fontFamily: 'monospace' }}>
                    {item.shareCode}
                  </span>
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, padding: '0.2rem 0.55rem', borderRadius: '9999px', background: status === 'open' ? '#ecfdf5' : '#fef2f2', color: status === 'open' ? '#059669' : '#dc2626' }}>
                    {statusText}
                  </span>
                </div>

                <h3 style={{ margin: '0 0 0.3rem', fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
                  {item.title}
                </h3>
                <div style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '0.75rem' }}>
                  {item.className ? `Đơn vị / Nhóm: ${item.className} • ` : ''}
                  <strong>{item._count?.submissions ?? 0}</strong> lượt gửi • Tối đa {item.maxFileSizeMb}MB
                  {(item.startsAt || item.endsAt) && (
                    <div style={{ marginTop: '0.3rem' }}>
                      {item.startsAt ? formatAssignmentTime(item.startsAt) : 'Không giới hạn bắt đầu'}
                      {' – '}
                      {item.endsAt ? formatAssignmentTime(item.endsAt) : 'Không giới hạn kết thúc'}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  <button type="button" className="psm-icon-action" onClick={(e) => handleCopyShareLink(item.shareCode, e)}>
                    {copiedCode === item.shareCode ? <Check size={13} color="#10b981" /> : <Copy size={13} />}
                    <span>{copiedCode === item.shareCode ? 'Đã chép' : 'Copy link'}</span>
                  </button>
                  <button type="button" className="psm-icon-action" onClick={(e) => handleOpenQr(item, e)}>
                    <QrCode size={13} />
                    <span>Mã QR</span>
                  </button>
                  <button type="button" className="psm-icon-action" onClick={(e) => openScheduleEditor(item, e)}>
                    <CalendarClock size={13} />
                    <span>Thời hạn</span>
                  </button>
                  <Link
                    to={shareUrl}
                    target="_blank"
                    onClick={(e) => e.stopPropagation()}
                    className="psm-icon-action"
                    style={{ textDecoration: 'none' }}
                  >
                    <ExternalLink size={13} />
                    <span>Mở</span>
                  </Link>
                  <button type="button" className="psm-icon-action" onClick={(e) => handleToggleOpen(item, e)}>
                    {item.isOpen ? <Lock size={13} /> : <Unlock size={13} />}
                    <span>{item.isOpen ? 'Đóng' : 'Mở'}</span>
                  </button>
                  <button
                    type="button"
                    className="psm-icon-action"
                    style={{ color: '#ef4444' }}
                    onClick={(e) => handleDeleteAssignment(item, e)}
                    title="Xóa đợt nộp bài"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
          </div>
          {assignments.length > assignPageSize &&
            renderPagination(
              safeAssignPage,
              assignTotalPages,
              assignments.length,
              assignPageSize,
              setAssignPage,
              'đợt nộp bài',
              true
            )}
        </>
      )}

      {/* Bộ lọc tìm kiếm thông minh với Searchable Combobox */}
      <div className="psm-filter-bar">
        <div className="psm-search-wrap">
          <Search size={16} color="#64748b" style={{ position: 'absolute', left: '0.78rem', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            className="psm-search-input"
            placeholder="Tìm Họ và tên, thành viên, tên tệp, mô tả..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>

        <SearchableSelect
          value={selectedAssignmentId}
          onChange={setSelectedAssignmentId}
          options={assignmentComboOptions}
          placeholder="Tất cả đợt nộp bài"
          searchPlaceholder="Tìm đợt nộp bài / mã..."
        />

        <SearchableSelect
          value={classFilter}
          onChange={setClassFilter}
          options={classComboOptions}
          placeholder="Tất cả đơn vị / nhóm"
          searchPlaceholder="Tìm đơn vị / nhóm..."
        />

        <SearchableSelect
          value={typeFilter}
          onChange={(v) => setTypeFilter(v as any)}
          options={typeComboOptions}
          placeholder="Cá nhân & Nhóm"
          searchPlaceholder="Lọc hình thức..."
        />

        <SearchableSelect
          value={dateFilter}
          onChange={(v) => setDateFilter(v as any)}
          options={dateComboOptions}
          placeholder="Mọi thời gian"
          searchPlaceholder="Lọc thời gian..."
        />

        {selectedSubmissionIds.length > 0 ? (
          <button
            type="button"
            className="btn btn-primary"
            disabled={zipping}
            onClick={() => handleDownloadZip(selectedSubmissionIds, 'bai-nop-da-chon.zip')}
            style={{ padding: '0.55rem 0.95rem', fontSize: '0.84rem', whiteSpace: 'nowrap' }}
          >
            {zipping ? <Loader2 size={15} className="animate-spin" /> : <FileArchive size={15} />}
            <span>Tải {selectedSubmissionIds.length} bài (.zip)</span>
          </button>
        ) : (
          filteredSubmissions.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={zipping}
              onClick={() => handleDownloadZip(filteredSubmissions.map((s) => s.id), 'tat-ca-bai-nop.zip')}
              style={{ padding: '0.55rem 0.95rem', fontSize: '0.84rem', whiteSpace: 'nowrap' }}
            >
              {zipping ? <Loader2 size={15} className="animate-spin" /> : <FileArchive size={15} />}
              <span>Tải tất cả (.zip)</span>
            </button>
          )
        )}
      </div>

      {/* Desktop Table */}
      <div className="psm-table-card">
        <div className="psm-table-wrap">
          <table className="psm-table">
            <thead>
              <tr>
                <th style={{ width: '36px' }}>
                  <input
                    type="checkbox"
                    checked={filteredSubmissions.length > 0 && selectedSubmissionIds.length === filteredSubmissions.length}
                    onChange={toggleSelectAllFiltered}
                    aria-label="Chọn tất cả"
                  />
                </th>
                <th>Người nộp / Nhóm</th>
                <th>Đơn vị / Nhóm & đợt nộp</th>
                <th>Mô tả nội dung</th>
                <th>Tệp đã nộp (Google Drive)</th>
                <th>Thời gian</th>
                <th style={{ width: '60px' }}>Xóa</th>
              </tr>
            </thead>
            <tbody>
              {filteredSubmissions.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#64748b' }}>
                    Chưa có bài nộp nào phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                pagedSubmissions.map((sub) => {
                  let members: string[] = [];
                  try {
                    members = sub.groupMembers ? JSON.parse(sub.groupMembers) : [];
                  } catch {}
                  const isChecked = selectedSubmissionIds.includes(sub.id);

                  return (
                    <tr key={sub.id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() =>
                            setSelectedSubmissionIds((prev) =>
                              isChecked ? prev.filter((id) => id !== sub.id) : [...prev, sub.id]
                            )
                          }
                          aria-label={`Chọn bài nộp của ${sub.studentName}`}
                        />
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          {sub.submitType === 'GROUP' ? <Users size={15} color="#4f46e5" /> : <User size={15} color="#2563eb" />}
                          <span>{sub.studentName}</span>
                        </div>
                        <span
                          style={{
                            display: 'inline-block',
                            marginTop: '0.25rem',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            padding: '0.12rem 0.48rem',
                            borderRadius: '9999px',
                            background: sub.submitType === 'GROUP' ? '#eef2ff' : '#eff6ff',
                            color: sub.submitType === 'GROUP' ? '#4338ca' : '#1d4ed8',
                          }}
                        >
                          {sub.submitType === 'GROUP' ? `Nhóm (${members.length} TV)` : 'Cá nhân'}
                        </span>
                        {sub.submitType === 'GROUP' && members.length > 0 && (
                          <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '0.35rem', lineHeight: 1.4 }}>
                            Thành viên: {members.join(', ')}
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#1e293b' }}>{sub.className}</div>
                        {sub.assignment && (
                          <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.2rem' }}>
                            {sub.assignment.title}
                          </div>
                        )}
                      </td>
                      <td style={{ maxWidth: '280px', color: '#475569', fontSize: '0.84rem', lineHeight: 1.45 }}>
                        {sub.description || <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Không có mô tả</span>}
                      </td>
                      <td style={{ minWidth: '300px' }}>{renderFileChips(sub)}</td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem', color: '#64748b' }}>
                        {new Date(sub.createdAt).toLocaleString('vi-VN')}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="psm-icon-action"
                          style={{ color: '#ef4444' }}
                          onClick={() => handleDeleteSubmission(sub)}
                          title="Xóa bài nộp"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {renderPagination(
          safeSubPage,
          subTotalPages,
          filteredSubmissions.length,
          subPageSize,
          setSubPage,
          'bài nộp',
          false,
          setSubPageSize
        )}
      </div>

      {/* Mobile Cards */}
      <div className="psm-mobile-cards">
        {filteredSubmissions.length === 0 ? (
          <div className="psm-mobile-card" style={{ textAlign: 'center', color: '#64748b', padding: '2rem 1rem' }}>
            Chưa có bài nộp nào phù hợp với bộ lọc hiện tại.
          </div>
        ) : (
          <>
            {pagedSubmissions.map((sub) => {
            let members: string[] = [];
            try {
              members = sub.groupMembers ? JSON.parse(sub.groupMembers) : [];
            } catch {}
            const isChecked = selectedSubmissionIds.includes(sub.id);
            return (
              <div key={sub.id} className="psm-mobile-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, color: '#0f172a' }}>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() =>
                        setSelectedSubmissionIds((prev) =>
                          isChecked ? prev.filter((id) => id !== sub.id) : [...prev, sub.id]
                        )
                      }
                    />
                    <span>{sub.studentName}</span>
                  </label>
                  <button
                    type="button"
                    className="psm-icon-action"
                    style={{ color: '#ef4444' }}
                    onClick={() => handleDeleteSubmission(sub)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.5rem', fontSize: '0.78rem' }}>
                  <span style={{ background: '#eff6ff', color: '#1d4ed8', fontWeight: 700, padding: '0.15rem 0.5rem', borderRadius: '9999px' }}>
                    Đơn vị / Nhóm: {sub.className}
                  </span>
                  <span style={{ background: '#eef2ff', color: '#4338ca', fontWeight: 700, padding: '0.15rem 0.5rem', borderRadius: '9999px' }}>
                    {sub.submitType === 'GROUP' ? `Nhóm (${members.length} TV)` : 'Cá nhân'}
                  </span>
                </div>

                {sub.submitType === 'GROUP' && members.length > 0 && (
                  <div style={{ fontSize: '0.8rem', color: '#475569', marginBottom: '0.45rem' }}>
                    <strong>Thành viên:</strong> {members.join(', ')}
                  </div>
                )}

                {sub.description && (
                  <div style={{ fontSize: '0.82rem', color: '#475569', marginBottom: '0.55rem' }}>
                    {sub.description}
                  </div>
                )}

                <div style={{ marginBottom: '0.5rem' }}>{renderFileChips(sub)}</div>

                <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                  {sub.assignment?.title ? `${sub.assignment.title} • ` : ''}
                  {new Date(sub.createdAt).toLocaleString('vi-VN')}
                </div>
              </div>
            );
          })}
            {renderPagination(
              safeSubPage,
              subTotalPages,
              filteredSubmissions.length,
              subPageSize,
              setSubPage,
              'bài nộp',
              true,
              setSubPageSize
            )}
          </>
        )}
      </div>

      {/* Modal Tạo Đợt Nộp Bài */}
      {createOpen && (
        <div className="psm-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setCreateOpen(false)}>
          <div className="psm-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.15rem 1.35rem', borderBottom: '1px solid #f1f5f9' }}>
              <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700 }}>Tạo link nhận nội dung</h3>
              <button type="button" onClick={() => setCreateOpen(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateAssignment} style={{ padding: '1.25rem 1.35rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Tên đợt *
                </label>
                <input
                  type="text"
                  className="psm-search-input"
                  style={{ paddingLeft: '0.85rem' }}
                  placeholder="Ví dụ: Hồ sơ tháng 12"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Đơn vị / Nhóm (không bắt buộc)
                </label>
                <input
                  type="text"
                  className="psm-search-input"
                  style={{ paddingLeft: '0.85rem' }}
                  placeholder="Ví dụ: Bộ phận A"
                  value={newClass}
                  onChange={(e) => setNewClass(e.target.value)}
                />
              </div>
              <div className="psm-date-range">
                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                    Bắt đầu nhận nội dung (không bắt buộc)
                  </label>
                  <input
                    type="datetime-local"
                    className="psm-search-input"
                    style={{ paddingLeft: '0.85rem' }}
                    value={newStartsAt}
                    onChange={(e) => setNewStartsAt(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                    Kết thúc nhận nội dung (không bắt buộc)
                  </label>
                  <input
                    type="datetime-local"
                    className="psm-search-input"
                    style={{ paddingLeft: '0.85rem' }}
                    value={newEndsAt}
                    onChange={(e) => setNewEndsAt(e.target.value)}
                  />
                </div>
                <small>Để trống thời điểm nào thì không giới hạn thời điểm đó. Link sẽ tự khóa sau giờ kết thúc.</small>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Hướng dẫn nộp bài
                </label>
                <textarea
                  rows={3}
                  className="psm-search-input"
                  style={{ paddingLeft: '0.85rem' }}
                  placeholder="Yêu cầu định dạng file, nội dung cần nộp..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Giới hạn dung lượng mỗi tệp
                </label>
                <select
                  className="psm-select"
                  value={newMaxSizeMb}
                  onChange={(e) => setNewMaxSizeMb(Number(e.target.value))}
                >
                  <option value={25}>25 MB / tệp</option>
                  <option value={50}>50 MB / tệp</option>
                  <option value={100}>100 MB / tệp (Khuyên dùng)</option>
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.4rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                  <span>Tạo đợt nộp</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {scheduleItem && (
        <div className="psm-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setScheduleItem(null)}>
          <div className="psm-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.15rem 1.35rem', borderBottom: '1px solid #f1f5f9' }}>
              <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700 }}>Thời hạn nhận nội dung</h3>
              <button type="button" onClick={() => setScheduleItem(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveSchedule} style={{ padding: '1.25rem 1.35rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <strong style={{ color: '#0f172a' }}>{scheduleItem.title}</strong>
              <div className="psm-date-range">
                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                    Bắt đầu nhận nội dung
                  </label>
                  <input
                    type="datetime-local"
                    className="psm-search-input"
                    style={{ paddingLeft: '0.85rem' }}
                    value={scheduleStartsAt}
                    onChange={(e) => setScheduleStartsAt(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                    Kết thúc nhận nội dung
                  </label>
                  <input
                    type="datetime-local"
                    className="psm-search-input"
                    style={{ paddingLeft: '0.85rem' }}
                    value={scheduleEndsAt}
                    onChange={(e) => setScheduleEndsAt(e.target.value)}
                  />
                </div>
                <small>Để trống thời điểm nào thì không giới hạn thời điểm đó. Sau giờ kết thúc, link tự khóa.</small>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setScheduleItem(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingSchedule}>
                  {savingSchedule ? <Loader2 size={16} className="animate-spin" /> : <CalendarClock size={16} />}
                  <span>Lưu thời hạn</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal QR Code */}
      {qrModal && (
        <div className="psm-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setQrModal(null)}>
          <div className="psm-modal" style={{ maxWidth: '380px', textAlign: 'center', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Mã QR Nộp Bài</h3>
              <button type="button" onClick={() => setQrModal(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}>
                <X size={20} />
              </button>
            </div>
            <p style={{ fontWeight: 700, color: '#0f172a', marginBottom: '0.75rem' }}>{qrModal.title}</p>
            <img src={qrModal.dataUrl} alt="QR Nộp bài" style={{ width: '240px', height: '240px', borderRadius: '12px', border: '1px solid #e2e8f0', margin: '0 auto' }} />
            <p style={{ fontSize: '0.78rem', color: '#64748b', wordBreak: 'break-all', marginTop: '0.75rem' }}>{qrModal.url}</p>
          </div>
        </div>
      )}

      {/* Modal Xem Trước File */}
      {previewFile && (
        <div className="psm-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setPreviewFile(null)}>
          <div className="psm-modal psm-preview-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.9rem 1.25rem', borderBottom: '1px solid #e2e8f0', background: '#f8fafc' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                <FileText size={18} color="#2563eb" />
                <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {previewFile.fileName}
                </strong>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <a
                  href={`/api/practice-submissions?action=download-file&fileId=${encodeURIComponent(previewFile.id)}&token=${encodeURIComponent(token)}`}
                  className="psm-icon-action"
                  style={{ textDecoration: 'none' }}
                >
                  <Download size={14} /> Tải về
                </a>
                <a
                  href={previewFile.driveViewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="psm-icon-action"
                  style={{ textDecoration: 'none' }}
                >
                  <ExternalLink size={14} /> Drive
                </a>
                <button type="button" onClick={() => setPreviewFile(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b', padding: '0.25rem' }}>
                  <X size={20} />
                </button>
              </div>
            </div>

            <div style={{ flex: 1, overflow: 'auto', background: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
              {(() => {
                const kind = getPreviewKind(previewFile);
                const streamUrl = `/api/practice-submissions?action=preview-file&fileId=${encodeURIComponent(previewFile.id)}&token=${encodeURIComponent(token)}`;
                if (kind === 'image') {
                  return <img src={streamUrl} alt={previewFile.fileName} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: '8px' }} />;
                }
                if (kind === 'pdf') {
                  return <iframe src={streamUrl} title={previewFile.fileName} style={{ width: '100%', height: '100%', border: 'none', borderRadius: '8px', background: '#fff' }} />;
                }
                if (kind === 'video') {
                  return <video src={streamUrl} controls style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: '8px' }} />;
                }
                if (kind === 'audio') {
                  return <audio src={streamUrl} controls style={{ width: '80%' }} />;
                }
                if (kind === 'office') {
                  return (
                    <iframe
                      src={`https://drive.google.com/file/d/${previewFile.driveFileId}/preview`}
                      title={previewFile.fileName}
                      style={{ width: '100%', height: '100%', border: 'none', borderRadius: '8px', background: '#fff' }}
                    />
                  );
                }
                return (
                  <div style={{ width: '100%', height: '100%', overflow: 'auto', background: '#1e293b', color: '#e2e8f0', padding: '1.25rem', borderRadius: '10px', fontFamily: 'monospace', fontSize: '0.85rem', whiteSpace: 'pre-wrap' }}>
                    {loadingTextPreview ? 'Đang tải nội dung...' : previewTextContent}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PracticeSubmissionManager;
