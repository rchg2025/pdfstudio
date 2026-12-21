import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  FolderUp,
  GraduationCap,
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

  const effectiveMaxMb = Math.max(assignment?.maxFileSizeMb || 100, 100);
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

  const uploadViaXhr = (payload: any): Promise<any> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/practice-submissions?action=submit');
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
        code: assignment.shareCode,
        studentName: cleanName,
        className: cleanClass,
        submitType,
        groupMembers: submitType === 'GROUP' ? validMembers : [],
        description: description.trim(),
        files: encodedFiles,
      });

      setSubmittedResult(data.submission);
    } catch (err: any) {
      setSubmitError(err.message || 'Có lỗi xảy ra khi tải bài lên hệ thống.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!code) {
    return (
      <div className="practice-submit-shell compact">
        <div className="ps-form-card">
          <div className="ps-info-banner">
            <div className="ps-code-pill">
              <FolderUp size={14} /> Cổng Nộp Bài Thực Hành
            </div>
            <h1>Nhập Mã Đợt Nộp Bài</h1>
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
              <label htmlFor="manual-code-input">Mã đợt nộp bài do giảng viên cung cấp</label>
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
              <span>Tiếp tục vào cổng nộp bài</span>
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
        <p style={{ color: '#475569', fontWeight: 600 }}>Đang tải thông tin đợt nộp bài...</p>
      </div>
    );
  }

  if (infoError || !assignment) {
    return (
      <div className="practice-submit-shell compact">
        <div className="ps-form-card" style={{ padding: '2.5rem 2rem', textAlign: 'center' }}>
          <AlertCircle size={48} color="#ef4444" style={{ margin: '0 auto 1rem' }} />
          <h2 style={{ margin: '0 0 0.5rem', color: '#0f172a' }}>Không tìm thấy đợt nộp bài</h2>
          <p style={{ color: '#64748b', marginBottom: '1.5rem' }}>{infoError || 'Mã đợt nộp bài không hợp lệ.'}</p>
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
          <h2 style={{ margin: '0 0 0.45rem', color: '#0f172a' }}>Nộp Bài Thành Công!</h2>
          <p style={{ color: '#475569', marginBottom: '1.5rem', lineHeight: 1.55 }}>
            Bài làm của <strong>{submittedResult.studentName}</strong> (Lớp{' '}
            <strong>{submittedResult.className}</strong>) đã được lưu trữ an toàn vào thư mục Google Drive của giảng viên.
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
              setUploadProgress(0);
            }}
          >
            Nộp thêm bài khác
          </button>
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
                <div className="ps-meta-icon"><GraduationCap size={16} /></div>
                <div>
                  <div className="ps-meta-label">Giảng viên phụ trách</div>
                  <div className="ps-meta-val">{assignment.ownerName}</div>
                </div>
              </div>

              {assignment.className && (
                <div className="ps-meta-row">
                  <div className="ps-meta-icon"><Users size={16} /></div>
                  <div>
                    <div className="ps-meta-label">Lớp học phần</div>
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

              {assignment.description && (
                <div className="ps-guide-box">
                  <strong style={{ display: 'block', color: '#0f172a', marginBottom: '0.25rem' }}>
                    Hướng dẫn từ giảng viên:
                  </strong>
                  {assignment.description}
                </div>
              )}
            </div>
          </div>

          <div className="ps-checklist-card">
            <div className="ps-checklist-title">
              <Info size={14} /> Lưu ý khi nộp bài
            </div>
            <ul className="ps-checklist-list">
              <li>Kiểm tra đúng <strong>Họ và tên</strong> và <strong>Lớp</strong> trước khi gửi.</li>
              <li>Nếu làm theo nhóm, điền đầy đủ tên tất cả thành viên.</li>
              <li>Hỗ trợ tải nhiều tệp cùng lúc (tối đa <strong>{effectiveMaxMb}MB/tệp</strong>).</li>
              <li>Tệp được lưu trực tiếp lên Google Drive hệ thống.</li>
            </ul>
          </div>
        </aside>

        {/* Cột phải: Biểu mẫu nộp bài */}
        <section className="ps-form-card">
          <div className="ps-form-header">
            <h2>Phiếu Nộp Sản Phẩm Thực Hành</h2>
            <span className={`ps-status-pill ${assignment.isOpen ? 'open' : 'closed'}`}>
              <ShieldCheck size={14} />
              {assignment.isOpen ? 'Đang mở nhận bài' : 'Đã đóng'}
            </span>
          </div>

          {!assignment.isOpen ? (
            <div className="ps-form-body" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
              <Lock size={46} color="#ef4444" style={{ margin: '0 auto 0.75rem' }} />
              <h3 style={{ margin: '0 0 0.4rem', color: '#0f172a' }}>Đợt nộp bài đã đóng</h3>
              <p style={{ color: '#64748b', margin: 0 }}>
                Giảng viên đã tạm khóa nhận bài cho đợt thực hành này.
              </p>
            </div>
          ) : (
            <form className="ps-form-body" onSubmit={handleSubmit}>
              {/* Bước 1 */}
              <div>
                <div className="ps-step-label">
                  <span className="ps-step-num">1</span> Thông tin sinh viên & hình thức nộp
                </div>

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

                <div className="ps-field" style={{ marginTop: '1rem' }}>
                  <label>Hình thức nộp *</label>
                  <div className="ps-type-toggle">
                    <button
                      type="button"
                      className={`ps-type-btn ${submitType === 'INDIVIDUAL' ? 'active' : ''}`}
                      onClick={() => setSubmitType('INDIVIDUAL')}
                    >
                      <User size={19} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Nộp Cá nhân</div>
                        <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>1 sinh viên thực hiện</div>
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
                        <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>Nhập tên từng thành viên</div>
                      </div>
                    </button>
                  </div>
                </div>

                {submitType === 'GROUP' && (
                  <div className="ps-group-box" style={{ marginTop: '0.9rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#1e293b' }}>
                        Danh sách thành viên nhóm *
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
                  <span className="ps-step-num">2</span> Mô tả ngắn & Tải sản phẩm lên
                </div>

                <div className="ps-field" style={{ marginBottom: '1rem' }}>
                  <label htmlFor="submit-desc">Mô tả ngắn về nội dung bài nộp</label>
                  <textarea
                    id="submit-desc"
                    rows={3}
                    className="ps-textarea"
                    placeholder="Ví dụ: Sản phẩm thiết kế giao diện trang chủ + báo cáo PDF thực hành buổi 3..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="ps-field">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <label style={{ margin: 0 }}>
                      Tệp bài làm / sản phẩm *
                    </label>
                    <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#2563eb' }}>
                      Tối đa {effectiveMaxMb} MB / tệp
                    </span>
                  </div>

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
                    <span>Đang tải bài lên ({uploadProgress}%)...</span>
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
        </section>
      </div>
    </div>
  );
};

export default PracticeSubmit;
