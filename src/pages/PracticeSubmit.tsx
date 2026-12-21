import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  FileText,
  FolderUp,
  Loader2,
  Plus,
  Send,
  Trash2,
  User,
  Users,
  AlertCircle,
  Lock,
  ArrowRight,
} from 'lucide-react';
import './PracticeSubmit.css';

interface AssignmentPublicInfo {
  id: string;
  shareCode: string;
  title: string;
  className: string | null;
  description: string | null;
  isOpen: boolean;
  allowMultipleFiles: boolean;
  maxFileSizeMb: number;
  ownerName: string;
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
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [manualCode, setManualCode] = useState('');
  const [loadingInfo, setLoadingInfo] = useState(Boolean(code));
  const [infoError, setInfoError] = useState('');
  const [assignment, setAssignment] = useState<AssignmentPublicInfo | null>(null);

  // Student form fields
  const [studentName, setStudentName] = useState('');
  const [className, setClassName] = useState('');
  const [submitType, setSubmitType] = useState<'INDIVIDUAL' | 'GROUP'>('INDIVIDUAL');
  const [groupMembers, setGroupMembers] = useState<string[]>(['', '']);
  const [description, setDescription] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<SelectedUploadFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedResult, setSubmittedResult] = useState<any | null>(null);

  useEffect(() => {
    if (!code) {
      setLoadingInfo(false);
      setAssignment(null);
      return;
    }

    let active = true;
    setLoadingInfo(true);
    setInfoError('');

    fetch(`/api/practice-submissions?action=public-info&code=${encodeURIComponent(code)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Không tìm thấy đợt nộp bài.');
        return data.assignment as AssignmentPublicInfo;
      })
      .then((info) => {
        if (!active) return;
        setAssignment(info);
        if (info.className && !className) {
          setClassName(info.className);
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
  }, [code]);

  const handleAddFiles = (fileList: FileList | null) => {
    if (!fileList || !assignment) return;
    const maxBytes = (assignment.maxFileSizeMb || 25) * 1024 * 1024;
    const incoming: SelectedUploadFile[] = [];

    for (const file of Array.from(fileList)) {
      if (file.size > maxBytes) {
        setSubmitError(`Tệp "${file.name}" vượt quá giới hạn ${assignment.maxFileSizeMb}MB.`);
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

    setSubmitError('');
    if (assignment.allowMultipleFiles) {
      setSelectedFiles((prev) => [...prev, ...incoming]);
    } else if (incoming.length > 0) {
      setSelectedFiles([incoming[0]]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignment) return;

    setSubmitError('');
    const cleanName = studentName.trim();
    const cleanClass = className.trim();

    if (!cleanName || !cleanClass) {
      setSubmitError('Vui lòng nhập đầy đủ Họ và tên và Lớp.');
      return;
    }

    const validMembers = groupMembers.map((m) => m.trim()).filter(Boolean);
    if (submitType === 'GROUP' && validMembers.length === 0) {
      setSubmitError('Vui lòng nhập họ và tên ít nhất 1 thành viên trong nhóm.');
      return;
    }

    if (selectedFiles.length === 0) {
      setSubmitError('Vui lòng chọn ít nhất 1 tệp sản phẩm / bài tập để tải lên.');
      return;
    }

    try {
      setSubmitting(true);
      const encodedFiles = await Promise.all(
        selectedFiles.map(async (item) => ({
          fileName: item.fileName,
          mimeType: item.mimeType,
          fileSize: item.fileSize,
          fileBase64: await readFileAsBase64(item.file),
        }))
      );

      const res = await fetch('/api/practice-submissions?action=submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: assignment.shareCode,
          studentName: cleanName,
          className: cleanClass,
          submitType,
          groupMembers: submitType === 'GROUP' ? validMembers : [],
          description: description.trim(),
          files: encodedFiles,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Nộp bài thất bại.');
      }

      setSubmittedResult(data.submission);
    } catch (err: any) {
      setSubmitError(err.message || 'Có lỗi xảy ra khi tải bài lên hệ thống.');
    } finally {
      setSubmitting(false);
    }
  };

  // Màn hình nhập mã khi chưa có :code trên URL
  if (!code) {
    return (
      <div className="practice-submit-page">
        <div className="ps-card">
          <div className="ps-hero">
            <div className="ps-hero-badge">
              <FolderUp size={14} /> Cổng Nộp Bài Thực Hành Sinh Viên
            </div>
            <h1>Nộp Sản Phẩm & Bài Tập Thực Hành</h1>
            <div className="ps-hero-meta">
              <span>Nhập mã đợt nộp bài do giảng viên cung cấp để bắt đầu</span>
            </div>
          </div>
          <form
            className="ps-body"
            onSubmit={(e) => {
              e.preventDefault();
              const clean = manualCode.trim().toUpperCase();
              if (clean) navigate(`/nop-bai/${encodeURIComponent(clean)}`);
            }}
          >
            <div className="ps-field">
              <label htmlFor="manual-code-input">Mã đợt nộp bài</label>
              <input
                id="manual-code-input"
                type="text"
                className="ps-input"
                placeholder="Ví dụ: NB83K2"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                required
              />
            </div>
            <button type="submit" className="ps-submit-btn">
              <span>Tiếp tục vào trang nộp bài</span>
              <ArrowRight size={18} />
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (loadingInfo) {
    return (
      <div className="practice-submit-page" style={{ textAlign: 'center', padding: '5rem 1rem' }}>
        <Loader2 className="animate-spin" size={36} style={{ margin: '0 auto 1rem', color: '#2563eb' }} />
        <p style={{ color: '#475569', fontWeight: 600 }}>Đang tải thông tin đợt nộp bài...</p>
      </div>
    );
  }

  if (infoError || !assignment) {
    return (
      <div className="practice-submit-page">
        <div className="ps-card" style={{ padding: '2.5rem 2rem', textAlign: 'center' }}>
          <AlertCircle size={46} color="#ef4444" style={{ margin: '0 auto 1rem' }} />
          <h2 style={{ margin: '0 0 0.5rem', color: '#0f172a' }}>Không tìm thấy đợt nộp bài</h2>
          <p style={{ color: '#64748b', marginBottom: '1.5rem' }}>{infoError || 'Mã đợt nộp bài không hợp lệ.'}</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate('/nop-bai')}
          >
            Nhập lại mã khác
          </button>
        </div>
      </div>
    );
  }

  if (submittedResult) {
    return (
      <div className="practice-submit-page">
        <div className="ps-card" style={{ padding: '2.5rem 2rem', textAlign: 'center' }}>
          <CheckCircle2 size={54} color="#10b981" style={{ margin: '0 auto 1rem' }} />
          <h2 style={{ margin: '0 0 0.4rem', color: '#0f172a' }}>Nộp Bài Thành Công!</h2>
          <p style={{ color: '#475569', marginBottom: '1.5rem' }}>
            Bài làm của <strong>{submittedResult.studentName}</strong> (Lớp{' '}
            <strong>{submittedResult.className}</strong>) đã được lưu an toàn lên Google Drive hệ thống.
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

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setSubmittedResult(null);
              setSelectedFiles([]);
              setDescription('');
            }}
          >
            Nộp thêm bài khác
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="practice-submit-page">
      <div className="ps-card">
        <div className="ps-hero">
          <div className="ps-hero-badge">
            <FolderUp size={14} /> Mã nộp bài: {assignment.shareCode}
          </div>
          <h1>{assignment.title}</h1>
          <div className="ps-hero-meta">
            <span>Giảng viên: <strong>{assignment.ownerName}</strong></span>
            {assignment.className && <span>• Lớp: <strong>{assignment.className}</strong></span>}
            <span>• Tối đa {assignment.maxFileSizeMb}MB / tệp</span>
          </div>
          {assignment.description && (
            <p style={{ margin: '0.85rem 0 0', fontSize: '0.9rem', opacity: 0.94, lineHeight: 1.5 }}>
              {assignment.description}
            </p>
          )}
        </div>

        {!assignment.isOpen ? (
          <div className="ps-body" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
            <Lock size={44} color="#ef4444" style={{ margin: '0 auto 0.75rem' }} />
            <h3 style={{ margin: '0 0 0.4rem', color: '#0f172a' }}>Đợt nộp bài đã đóng</h3>
            <p style={{ color: '#64748b', margin: 0 }}>
              Giảng viên đã tạm khóa nhận bài cho đợt thực hành này. Vui lòng liên hệ giảng viên nếu cần hỗ trợ.
            </p>
          </div>
        ) : (
          <form className="ps-body" onSubmit={handleSubmit}>
            <div className="ps-form-grid">
              <div className="ps-field">
                <label htmlFor="student-name">Họ và tên sinh viên *</label>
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
                <label htmlFor="student-class">Lớp *</label>
                <input
                  id="student-class"
                  type="text"
                  className="ps-input"
                  placeholder="Ví dụ: CĐ24CNTT1"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="ps-field">
              <label>Hình thức nộp *</label>
              <div className="ps-type-toggle">
                <button
                  type="button"
                  className={`ps-type-btn ${submitType === 'INDIVIDUAL' ? 'active' : ''}`}
                  onClick={() => setSubmitType('INDIVIDUAL')}
                >
                  <User size={17} />
                  <span>Cá nhân</span>
                </button>
                <button
                  type="button"
                  className={`ps-type-btn ${submitType === 'GROUP' ? 'active' : ''}`}
                  onClick={() => setSubmitType('GROUP')}
                >
                  <Users size={17} />
                  <span>Nhóm</span>
                </button>
              </div>
            </div>

            {submitType === 'GROUP' && (
              <div className="ps-group-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#1e293b' }}>
                    Danh sách họ và tên từng thành viên nhóm *
                  </span>
                  <button
                    type="button"
                    onClick={() => setGroupMembers((prev) => [...prev, ''])}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      color: '#2563eb',
                      background: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      borderRadius: '8px',
                      padding: '0.3rem 0.65rem',
                      cursor: 'pointer',
                    }}
                  >
                    <Plus size={14} /> Thêm thành viên
                  </button>
                </div>

                {groupMembers.map((member, idx) => (
                  <div key={idx} className="ps-member-row">
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', width: '24px' }}>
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
                          padding: '0.55rem',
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

            <div className="ps-field">
              <label htmlFor="submit-desc">Mô tả ngắn về nội dung</label>
              <textarea
                id="submit-desc"
                rows={3}
                className="ps-textarea"
                placeholder="Ghi chú ngắn về sản phẩm, phần bài làm hoặc link/lưu ý thêm cho giảng viên..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="ps-field">
              <label>
                Tải file lên * {assignment.allowMultipleFiles ? '(Cho phép chọn nhiều file)' : '(Chỉ 1 file)'}
              </label>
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
                <FolderUp size={32} color="#2563eb" style={{ margin: '0 auto 0.5rem' }} />
                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.94rem' }}>
                  Nhấn để chọn tệp hoặc kéo thả tệp vào đây
                </div>
                <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.25rem' }}>
                  Hỗ trợ mọi định dạng (PDF, Word, Excel, PowerPoint, Ảnh, Video, ZIP, Code...) — tối đa {assignment.maxFileSizeMb}MB/tệp
                </div>
              </div>

              {selectedFiles.length > 0 && (
                <div className="ps-file-list">
                  {selectedFiles.map((item) => (
                    <div key={item.id} className="ps-file-item">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', minWidth: 0 }}>
                        <FileText size={16} color="#2563eb" />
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

            {submitError && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: '10px', fontSize: '0.88rem', fontWeight: 600 }}>
                {submitError}
              </div>
            )}

            <button type="submit" className="ps-submit-btn" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Đang tải bài lên Google Drive...</span>
                </>
              ) : (
                <>
                  <Send size={18} />
                  <span>Gửi Bài Thực Hành</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default PracticeSubmit;
