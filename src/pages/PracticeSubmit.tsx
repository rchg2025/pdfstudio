import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Copy,
  FileText,
  FolderUp,
  HardDrive,
  Info,
  Loader2,
  Lock,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  UploadCloud,
  User,
  Users,
} from 'lucide-react';
import './PracticeSubmit.css';

interface AssignmentPublicInfo {
  id: string;
  shareCode: string;
  title: string;
  className: string | null;
  description: string | null;
  isOpen: boolean;
  isManuallyOpen: boolean;
  startsAt: string | null;
  endsAt: string | null;
  allowMultipleFiles: boolean;
  maxFileSizeMb: number;
  ownerName: string;
}

interface ExistingSubmission {
  id: string;
  studentName: string;
  className: string;
  submitType: 'INDIVIDUAL' | 'GROUP';
  groupMembers: string | null;
  description: string | null;
  files: Array<{ id: string; fileName: string; fileSize: number }>;
}

interface SelectedUploadFile {
  id: string;
  file: File;
  fileName: string;
  mimeType: string;
  fileSize: number;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Không thể đọc tệp ${file.name}`));
    reader.readAsDataURL(file);
  });
}

const PracticeSubmit: React.FC = () => {
  const { code } = useParams<{ code?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const editToken = searchParams.get('edit') || new URLSearchParams(location.hash.slice(1)).get('edit') || '';
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [manualCode, setManualCode] = useState('');
  const [loadingInfo, setLoadingInfo] = useState(Boolean(code));
  const [infoError, setInfoError] = useState('');
  const [assignment, setAssignment] = useState<AssignmentPublicInfo | null>(null);
  const [existingSubmission, setExistingSubmission] = useState<ExistingSubmission | null>(null);
  const [removedExistingFileIds, setRemovedExistingFileIds] = useState<string[]>([]);
  const [now, setNow] = useState(Date.now());
  const [linkCopied, setLinkCopied] = useState(false);

  const [studentName, setStudentName] = useState('');
  const [className, setClassName] = useState('');
  const [submitType, setSubmitType] = useState<'INDIVIDUAL' | 'GROUP'>('INDIVIDUAL');
  const [groupMembers, setGroupMembers] = useState<string[]>(['', '']);
  const [description, setDescription] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<SelectedUploadFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadStage, setUploadStage] = useState<string>('');
  const [submitError, setSubmitError] = useState('');
  const [submittedResult, setSubmittedResult] = useState<any | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!code) {
      setLoadingInfo(false);
      setAssignment(null);
      setExistingSubmission(null);
      return;
    }

    let active = true;
    setLoadingInfo(true);
    setInfoError('');
    setExistingSubmission(null);

    const action = editToken ? 'edit-info' : 'public-info';
    const query = new URLSearchParams({ action, code });

    fetch(`/api/practice-submissions?${query}`, {
      headers: editToken ? { 'X-Edit-Token': editToken } : undefined,
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Không tìm thấy đợt nộp.');
        return data as { assignment: AssignmentPublicInfo; submission?: ExistingSubmission };
      })
      .then(({ assignment: info, submission }) => {
        if (!active) return;
        setAssignment(info);
        if (submission) {
          setExistingSubmission(submission);
          setStudentName(submission.studentName);
          setClassName(submission.className);
          setSubmitType(submission.submitType);
          setDescription(submission.description || '');
          setRemovedExistingFileIds([]);
          try {
            setGroupMembers(submission.groupMembers ? JSON.parse(submission.groupMembers) : ['', '']);
          } catch {
            setGroupMembers(['', '']);
          }
        } else if (info.className) {
          setClassName((current) => current || info.className || '');
        }
      })
      .catch((err: any) => {
        if (!active) return;
        setInfoError(err.message || 'Lỗi tải thông tin đợt nộp bài.');
      })
      .finally(() => {
        if (active) setLoadingInfo(false);
      });

    return () => {
      active = false;
    };
  }, [code, editToken]);

  const isSubmissionOpen = Boolean(
    assignment?.isManuallyOpen &&
    (!assignment.startsAt || new Date(assignment.startsAt).getTime() <= now) &&
    (!assignment.endsAt || new Date(assignment.endsAt).getTime() >= now)
  );

  const effectiveMaxMb = assignment?.maxFileSizeMb || 100;
  const totalSelectedBytes = useMemo(
    () => selectedFiles.reduce((sum, f) => sum + f.fileSize, 0),
    [selectedFiles]
  );

  const handleAddFiles = (fileList: FileList | null) => {
    if (!fileList || !assignment) return;
    const maxBytes = effectiveMaxMb * 1024 * 1024;
    const incoming: SelectedUploadFile[] = [];
    const errors: string[] = [];

    for (const file of Array.from(fileList)) {
      if (file.size > maxBytes) {
        errors.push(`Tệp "${file.name}" (${formatBytes(file.size)}) vượt quá giới hạn ${effectiveMaxMb}MB.`);
        continue;
      }
      incoming.push({
        id: `${file.name}_${file.size}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        file,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        fileSize: file.size,
      });
    }

    setSubmitError(errors.join(' '));
    if (assignment.allowMultipleFiles) {
      setSelectedFiles((prev) => [...prev, ...incoming]);
    } else if (incoming.length > 0) {
      setSelectedFiles([incoming[0]]);
    }
  };

  const uploadViaXhr = (payload: any, isEditing: boolean): Promise<any> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open(
        isEditing ? 'PATCH' : 'POST',
        `/api/practice-submissions?action=${isEditing ? 'edit-submission' : 'submit'}`
      );
      xhr.setRequestHeader('Content-Type', 'application/json');

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable) {
          const pct = Math.min(95, Math.round((evt.loaded / evt.total) * 95));
          setUploadProgress(pct);
          setUploadStage(
            pct < 90
              ? `Đang tải tệp lên máy chủ (${pct}%)...`
              : 'Đang đồng bộ lên Google Drive...'
          );
        }
      };

      xhr.onload = () => {
        try {
          const data = JSON.parse(xhr.responseText || '{}');
          if (xhr.status >= 200 && xhr.status < 300) {
            setUploadProgress(100);
            resolve(data);
          } else {
            reject(new Error(data.message || `Lỗi máy chủ (${xhr.status})`));
          }
        } catch {
          reject(new Error(`Lỗi phản hồi từ máy chủ (${xhr.status})`));
        }
      };

      xhr.onerror = () => reject(new Error('Mất kết nối mạng khi tải tệp lên.'));
      xhr.send(JSON.stringify(payload));
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignment) return;

    setSubmitError('');
    const cleanName = studentName.trim();
    const cleanClass = className.trim();

    if (!cleanName || !cleanClass) {
      setSubmitError('Vui lòng nhập đầy đủ Họ và tên và Đơn vị / Nhóm.');
      return;
    }

    const validMembers = groupMembers.map((m) => m.trim()).filter(Boolean);
    if (submitType === 'GROUP' && validMembers.length === 0) {
      setSubmitError('Vui lòng nhập họ và tên ít nhất 1 thành viên trong nhóm.');
      return;
    }

    const remainingExistingFiles = (existingSubmission?.files.length || 0) - removedExistingFileIds.length;
    if ((!existingSubmission && selectedFiles.length === 0) ||
        (existingSubmission && remainingExistingFiles + selectedFiles.length === 0)) {
      setSubmitError('Vui lòng chọn ít nhất 1 tệp để tải lên.');
      return;
    }

    try {
      setSubmitting(true);
      setUploadProgress(5);
      setUploadStage('Đang chuẩn bị dữ liệu tệp...');

      const encodedFiles = await Promise.all(
        selectedFiles.map(async (item) => ({
          fileName: item.fileName,
          mimeType: item.mimeType,
          fileSize: item.fileSize,
          fileBase64: await readFileAsBase64(item.file),
        }))
      );

      const data = await uploadViaXhr({
        ...(existingSubmission ? { token: editToken } : { code: assignment.shareCode }),
        removeFileIds: removedExistingFileIds,
        studentName: cleanName,
        className: cleanClass,
        submitType,
        groupMembers: submitType === 'GROUP' ? validMembers : [],
        description: description.trim(),
        files: encodedFiles,
      }, Boolean(existingSubmission));

      setSubmittedResult({ ...data.submission, editToken: data.editToken || editToken });
    } catch (err: any) {
      setSubmitError(err.message || 'Có lỗi xảy ra khi tải bài lên hệ thống.');
    } finally {
      setSubmitting(false);
    }
  };

  const editUrl = submittedResult?.editToken && code
    ? `${window.location.origin}/nop-bai/${encodeURIComponent(code)}#edit=${encodeURIComponent(submittedResult.editToken)}`
    : '';

  if (!code) {
    return (
      <div className="practice-submit-shell compact">
        <div className="ps-form-card">
          <div className="ps-info-banner">
            <div className="ps-code-pill">
              <FolderUp size={14} /> Cổng Nộp Bài
            </div>
            <h1>Nhập mã nộp</h1>
          </div>
          <form
            className="ps-form-body"
            onSubmit={(e) => {
              e.preventDefault();
              const clean = manualCode.trim().toUpperCase();
              if (clean) navigate(`/nop-bai/${encodeURIComponent(clean)}`);
            }}
          >
            <div className="ps-field">
              <label htmlFor="manual-code-input">Mã nộp do người quản lý cung cấp</label>
              <input
                id="manual-code-input"
                type="text"
                className="ps-input"
                placeholder="Ví dụ: NBMVNC"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                required
              />
            </div>
            <button type="submit" className="ps-submit-btn">
              <span>Tiếp tục</span>
              <ArrowRight size={18} />
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (loadingInfo) {
    return (
      <div className="practice-submit-shell compact" style={{ textAlign: 'center', padding: '5rem 1rem' }}>
        <Loader2 className="animate-spin" size={36} style={{ margin: '0 auto 1rem', color: '#2563eb' }} />
        <p style={{ color: '#475569', fontWeight: 600 }}>Đang tải thông tin...</p>
      </div>
    );
  }

  if (infoError || !assignment) {
    return (
      <div className="practice-submit-shell compact">
        <div className="ps-form-card" style={{ padding: '2.5rem 2rem', textAlign: 'center' }}>
          <AlertCircle size={48} color="#ef4444" style={{ margin: '0 auto 1rem' }} />
          <h2 style={{ margin: '0 0 0.5rem', color: '#0f172a' }}>Không tìm thấy thông tin</h2>
          <p style={{ color: '#64748b', marginBottom: '1.5rem' }}>{infoError || 'Mã nộp không hợp lệ.'}</p>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/nop-bai')}>
            Nhập lại mã khác
          </button>
        </div>
      </div>
    );
  }

  if (submittedResult) {
    return (
      <div className="practice-submit-shell compact">
        <div className="ps-form-card" style={{ padding: '2.5rem 2rem', textAlign: 'center' }}>
          <CheckCircle2 size={56} color="#10b981" style={{ margin: '0 auto 1rem' }} />
          <h2 style={{ margin: '0 0 0.45rem', color: '#0f172a' }}>
            {existingSubmission ? 'Đã cập nhật nội dung' : 'Nộp thành công'}
          </h2>
          <p style={{ color: '#475569', marginBottom: '1.5rem', lineHeight: 1.55 }}>
          Nội dung của <strong>{submittedResult.studentName}</strong> ({submittedResult.className}) đã được lưu.
          </p>

          <div className="ps-file-list" style={{ textAlign: 'left', marginBottom: '1.5rem' }}>
            {(submittedResult.files || []).map((f: any) => (
              <div key={f.id} className="ps-file-item">
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, fontSize: '0.88rem' }}>
                  <FileText size={16} color="#2563eb" /> {f.fileName}
                </span>
                <span style={{ fontSize: '0.78rem', color: '#64748b' }}>{formatBytes(f.fileSize)}</span>
              </div>
            ))}
          </div>

          {editUrl ? (
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              <p style={{ margin: 0, color: '#64748b', fontSize: '0.86rem' }}>
                Lưu liên kết riêng bên dưới để sửa trong thời gian cho phép. Không chia sẻ liên kết này công khai.
              </p>
              <input
                type="text"
                className="ps-input"
                value={editUrl}
                readOnly
                aria-label="Liên kết sửa nội dung"
                onFocus={(event) => event.currentTarget.select()}
              />
              <button
                type="button"
                className="btn btn-secondary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(editUrl);
                    setLinkCopied(true);
                    window.setTimeout(() => setLinkCopied(false), 2000);
                  } catch {
                    setSubmitError('Không thể sao chép tự động. Hãy chọn và sao chép liên kết phía trên.');
                  }
                }}
              >
                <Copy size={16} /> {linkCopied ? 'Đã sao chép liên kết sửa' : 'Sao chép liên kết sửa'}
              </button>
              {submitError && <p role="alert" style={{ margin: 0, color: '#dc2626', fontSize: '0.85rem' }}>{submitError}</p>}
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setSubmittedResult(null);
                  setSelectedFiles([]);
                  setRemovedExistingFileIds([]);
                  setUploadProgress(0);
                  if (existingSubmission) {
                    setExistingSubmission(submittedResult);
                  } else {
                    navigate(`/nop-bai/${encodeURIComponent(code)}#edit=${encodeURIComponent(submittedResult.editToken)}`);
                  }
                }}
              >
                Sửa tiếp nội dung
              </button>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="practice-submit-shell">
      <div className="ps-workspace">
        {/* Cột trái: Thông tin đợt nộp bài */}
        <aside className="ps-info-panel">
          <div className="ps-info-card">
            <div className="ps-info-banner">
              <div className="ps-code-pill">
                <FolderUp size={13} /> Mã đợt nộp: {assignment.shareCode}
              </div>
              <h1>{assignment.title}</h1>
            </div>

            <div className="ps-info-details">
              <div className="ps-meta-row">
                <div className="ps-meta-icon"><User size={16} /></div>
                <div>
                  <div className="ps-meta-label">Người quản lý</div>
                  <div className="ps-meta-val">{assignment.ownerName}</div>
                </div>
              </div>

              {assignment.className && (
                <div className="ps-meta-row">
                  <div className="ps-meta-icon"><Users size={16} /></div>
                  <div>
                    <div className="ps-meta-label">Đơn vị / Nhóm</div>
                    <div className="ps-meta-val">{assignment.className}</div>
                  </div>
                </div>
              )}

              <div className="ps-meta-row">
                <div className="ps-meta-icon"><HardDrive size={16} /></div>
                <div>
                  <div className="ps-meta-label">Dung lượng tệp tối đa</div>
                  <div className="ps-meta-val">{effectiveMaxMb} MB / tệp</div>
                </div>
              </div>

              {(assignment.startsAt || assignment.endsAt) && (
                <div className="ps-meta-row">
                  <div className="ps-meta-icon"><CalendarClock size={16} /></div>
                  <div>
                    <div className="ps-meta-label">Thời gian</div>
                    <div className="ps-meta-val">
                      {assignment.startsAt ? formatDateTime(assignment.startsAt) : 'Không giới hạn bắt đầu'}
                      {' – '}
                      {assignment.endsAt ? formatDateTime(assignment.endsAt) : 'Không giới hạn kết thúc'}
                    </div>
                  </div>
                </div>
              )}

              {assignment.description && (
                <div className="ps-guide-box">
                  <strong style={{ display: 'block', color: '#0f172a', marginBottom: '0.25rem' }}>
                    Thông tin:
                  </strong>
                  {assignment.description}
                </div>
              )}
            </div>
          </div>

          <div className="ps-checklist-card">
            <div className="ps-checklist-title">
              <Info size={14} /> Lưu ý
            </div>
            <ul className="ps-checklist-list">
              <li>Kiểm tra đúng <strong>Họ và tên</strong> và <strong>Đơn vị / Nhóm</strong> trước khi gửi.</li>
              <li>Nếu gửi theo nhóm, điền tên các thành viên.</li>
              <li>Hỗ trợ tải nhiều tệp cùng lúc (tối đa <strong>{effectiveMaxMb}MB/tệp</strong>).</li>
              {existingSubmission && <li>Bạn có thể giữ lại, gỡ hoặc tải thêm tệp.</li>}
            </ul>
          </div>
        </aside>

        {/* Cột phải: Biểu mẫu nộp bài */}
        <section className="ps-form-card">
          <div className="ps-form-header">
            <h2>{existingSubmission ? 'Sửa nội dung đã nộp' : 'Thông tin nộp'}</h2>
            <span className={`ps-status-pill ${isSubmissionOpen ? 'open' : 'closed'}`}>
              <ShieldCheck size={14} />
              {isSubmissionOpen ? (existingSubmission ? 'Có thể chỉnh sửa' : 'Đang nhận nội dung') : 'Đã khóa'}
            </span>
          </div>

          {!isSubmissionOpen ? (
            <div className="ps-form-body" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
              <Lock size={46} color="#ef4444" style={{ margin: '0 auto 0.75rem' }} />
              <h3 style={{ margin: '0 0 0.4rem', color: '#0f172a' }}>Link hiện không nhận nội dung</h3>
              <p style={{ color: '#64748b', margin: 0 }}>
                {assignment.startsAt && new Date(assignment.startsAt).getTime() > now
                  ? `Link sẽ mở lúc ${formatDateTime(assignment.startsAt)}.`
                  : assignment.endsAt && new Date(assignment.endsAt).getTime() < now
                    ? `Thời gian nhận nội dung đã kết thúc lúc ${formatDateTime(assignment.endsAt)}.`
                    : 'Link đang được người quản lý tạm khóa.'}
              </p>
            </div>
          ) : (
            <form className="ps-form-body" onSubmit={handleSubmit}>
              {/* Bước 1 */}
              <div>
                <div className="ps-step-label">
                  <span className="ps-step-num">1</span> Thông tin người nộp
                </div>

                <div className="ps-form-grid">
                  <div className="ps-field">
                    <label htmlFor="student-name">Họ và tên *</label>
                    <input
                      id="student-name"
                      type="text"
                      className="ps-input"
                      placeholder="Ví dụ: Nguyễn Văn An"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="ps-field">
                    <label htmlFor="student-class">Đơn vị / Nhóm *</label>
                    <input
                      id="student-class"
                      type="text"
                      className="ps-input"
                      placeholder="Ví dụ: Bộ phận A, Nhóm 1"
                      value={className}
                      onChange={(e) => setClassName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="ps-field" style={{ marginTop: '1rem' }}>
                  <label>Hình thức *</label>
                  <div className="ps-type-toggle">
                    <button
                      type="button"
                      className={`ps-type-btn ${submitType === 'INDIVIDUAL' ? 'active' : ''}`}
                      onClick={() => setSubmitType('INDIVIDUAL')}
                    >
                      <User size={19} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Nộp Cá nhân</div>
                        <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>Một người gửi</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      className={`ps-type-btn ${submitType === 'GROUP' ? 'active' : ''}`}
                      onClick={() => setSubmitType('GROUP')}
                    >
                      <Users size={19} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Nộp Theo Nhóm</div>
                        <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>Nhập tên thành viên</div>
                      </div>
                    </button>
                  </div>
                </div>

                {submitType === 'GROUP' && (
                  <div className="ps-group-box" style={{ marginTop: '0.9rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#1e293b' }}>
                        Thành viên *
                      </span>
                      <button
                        type="button"
                        onClick={() => setGroupMembers((prev) => [...prev, ''])}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          color: '#2563eb',
                          background: '#eff6ff',
                          border: '1px solid #bfdbfe',
                          borderRadius: '8px',
                          padding: '0.32rem 0.65rem',
                          cursor: 'pointer',
                        }}
                      >
                        <Plus size={14} /> Thêm thành viên
                      </button>
                    </div>

                    {groupMembers.map((member, idx) => (
                      <div key={idx} className="ps-member-row">
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', width: '24px' }}>
                          #{idx + 1}
                        </span>
                        <input
                          type="text"
                          className="ps-input"
                          placeholder={`Họ và tên thành viên ${idx + 1}`}
                          value={member}
                          onChange={(e) => {
                            const next = [...groupMembers];
                            next[idx] = e.target.value;
                            setGroupMembers(next);
                          }}
                        />
                        {groupMembers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setGroupMembers((prev) => prev.filter((_, i) => i !== idx))}
                            style={{
                              padding: '0.58rem',
                              borderRadius: '9px',
                              border: '1px solid #fecaca',
                              background: '#fef2f2',
                              color: '#ef4444',
                              cursor: 'pointer',
                            }}
                            title="Xóa thành viên này"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Bước 2 */}
              <div>
                <div className="ps-step-label">
                  <span className="ps-step-num">2</span> Nội dung và tệp đính kèm
                </div>

                <div className="ps-field" style={{ marginBottom: '1rem' }}>
                  <label htmlFor="submit-desc">Mô tả</label>
                  <textarea
                    id="submit-desc"
                    rows={3}
                    className="ps-textarea"
                    placeholder="Nhập nội dung mô tả..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="ps-field">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <label style={{ margin: 0 }}>
                      Tệp đính kèm {existingSubmission ? '(không bắt buộc)' : '*'}
                    </label>
                    <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#2563eb' }}>
                      Tối đa {effectiveMaxMb} MB / tệp
                    </span>
                  </div>

                  {existingSubmission && existingSubmission.files.length > 0 && (
                    <div className="ps-file-list">
                      <strong style={{ fontSize: '0.82rem', color: '#334155' }}>Tệp hiện có</strong>
                      {existingSubmission.files.map((file) => removedExistingFileIds.includes(file.id) ? null : (
                        <div key={file.id} className="ps-file-item">
                          <span>{file.fileName}</span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                            <span style={{ fontSize: '0.78rem', color: '#64748b' }}>{formatBytes(file.fileSize)}</span>
                            <button
                              type="button"
                              onClick={() => setRemovedExistingFileIds((prev) => [...prev, file.id])}
                              aria-label={`Gỡ tệp ${file.fileName}`}
                              style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer' }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple={assignment.allowMultipleFiles}
                    className="hidden"
                    onChange={(e) => {
                      handleAddFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                  <div
                    className={`ps-dropzone ${isDragOver ? 'drag-over' : ''}`}
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragOver(true);
                    }}
                    onDragLeave={() => setIsDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragOver(false);
                      handleAddFiles(e.dataTransfer.files);
                    }}
                  >
                    <UploadCloud size={36} color="#2563eb" style={{ margin: '0 auto 0.5rem' }} />
                    <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.95rem' }}>
                      Nhấn để chọn tệp hoặc kéo thả vào đây
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.3rem' }}>
                      PDF, Word, Excel, PowerPoint, Ảnh, Video, ZIP, Mã nguồn... (tối đa {effectiveMaxMb}MB/tệp)
                    </div>
                  </div>

                  {selectedFiles.length > 0 && (
                    <div className="ps-file-list">
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#475569', fontWeight: 600 }}>
                        <span>Đã chọn {selectedFiles.length} tệp</span>
                        <span>Tổng dung lượng: {formatBytes(totalSelectedBytes)}</span>
                      </div>
                      {selectedFiles.map((item) => (
                        <div key={item.id} className="ps-file-item">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', minWidth: 0 }}>
                            <FileText size={16} color="#2563eb" style={{ flexShrink: 0 }} />
                            <span style={{ fontWeight: 600, fontSize: '0.86rem', color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {item.fileName}
                            </span>
                            <span style={{ fontSize: '0.76rem', color: '#64748b', flexShrink: 0 }}>
                              ({formatBytes(item.fileSize)})
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedFiles((prev) => prev.filter((f) => f.id !== item.id))}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              color: '#ef4444',
                              cursor: 'pointer',
                              padding: '0.25rem',
                            }}
                            title="Gỡ tệp"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {submitting && (
                <div className="ps-progress-wrap">
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.83rem', fontWeight: 700, color: '#1d4ed8' }}>
                    <span>{uploadStage}</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="ps-progress-bar-bg">
                    <div className="ps-progress-bar-fill" style={{ width: `${uploadProgress}%` }} />
                  </div>
                </div>
              )}

              {submitError && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: '11px', fontSize: '0.88rem', fontWeight: 600 }}>
                  {submitError}
                </div>
              )}

              <button type="submit" className="ps-submit-btn" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>Đang tải lên ({uploadProgress}%)...</span>
                  </>
                ) : (
                  <>
                    <Send size={18} />
                    <span>{existingSubmission ? 'Lưu thay đổi' : 'Nộp'}</span>
                  </>
                )}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
};

export default PracticeSubmit;
