import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import Modal from '../../components/common/Modal';
import {
  toDateTimeLocalInput,
  fromDateTimeLocalInput,
  addHoursFromNowOrValue,
  formatSurveyDateTime
} from '../../utils/dateTime';
import { 
  ArrowLeft, 
  Save,
  Eye
} from 'lucide-react';

const PRESET_OFFSETS = [
  { hours: 72, label: '3 ngày trước hạn' },
  { hours: 24, label: '1 ngày trước hạn' },
  { hours: 3, label: '3 giờ trước hạn' }
];

export default function SurveyEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();
  const isEditing = !!id;

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    faculty_id: '',
    status: 'PUBLISHED',
    start_time: '',
    end_time: '',
    is_anonymous: false,
    reminder_enabled: true,
    reminder_offsets: [72, 24, 3],
    targets: [{ target_type: 'ALL', target_value: 'ALL' }]
  });

  const [faculties, setFaculties] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewData, setPreviewData] = useState({ subject: '', html: '' });
  const [loadingPreview, setLoadingPreview] = useState(false);

  useEffect(() => {
    fetchFaculties();
    if (isEditing) {
      fetchSurveyDetail();
    }
  }, [id]);

  const fetchFaculties = async () => {
    try {
      const res = await api.get('/surveys/faculties');
      if (res.data.success) {
        setFaculties(res.data.data);
      }
    } catch (e) {}
  };

  const fetchSurveyDetail = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/surveys/${id}`);
      if (res.data.success) {
        const s = res.data.data;
        const parsedOffsets = (s.reminder_offsets || '72,24,3')
          .split(',')
          .map((x) => Number(x.trim()))
          .filter((n) => Number.isInteger(n) && n >= 1 && n <= 720);
        setFormData({
          title: s.title,
          description: s.description || '',
          faculty_id: s.faculty_id || '',
          status: s.status || 'DRAFT',
          start_time: toDateTimeLocalInput(s.start_time),
          end_time: toDateTimeLocalInput(s.end_time),
          is_anonymous: s.is_anonymous === 1,
          reminder_enabled: s.reminder_enabled !== 0,
          reminder_offsets: parsedOffsets.length > 0 ? parsedOffsets : [72, 24, 3],
          targets: s.targets && s.targets.length > 0 ? s.targets : [{ target_type: 'ALL', target_value: 'ALL' }]
        });
      }
    } catch (err) {
      toastError('Không thể tải chi tiết khảo sát.');
    } finally {
      setLoading(false);
    }
  };

  const handleTargetChange = (index, field, value) => {
    const updated = [...formData.targets];
    updated[index][field] = value;
    if (field === 'target_type' && value === 'ALL') {
      updated[index].target_value = 'ALL';
    }
    setFormData({ ...formData, targets: updated });
  };

  const addTarget = () => {
    setFormData({
      ...formData,
      targets: [...formData.targets, { target_type: 'FACULTY', target_value: 'CNTT' }]
    });
  };

  const removeTarget = (index) => {
    if (formData.targets.length === 1) return;
    setFormData({
      ...formData,
      targets: formData.targets.filter((_, i) => i !== index)
    });
  };

  const toggleReminderOffset = (hours) => {
    setFormData((prev) => {
      const exists = prev.reminder_offsets.includes(hours);
      const next = exists
        ? prev.reminder_offsets.filter((h) => h !== hours)
        : [...prev.reminder_offsets, hours].sort((a, b) => b - a);
      return { ...prev, reminder_offsets: next };
    });
  };

  const handleOpenPreviewEmail = async () => {
    setIsPreviewOpen(true);
    if (isEditing) {
      setLoadingPreview(true);
      try {
        const res = await api.get(`/reminders/survey/${id}/preview`);
        if (res.data?.success) {
          setPreviewData(res.data.data);
          setLoadingPreview(false);
          return;
        }
      } catch (_) {}
      setLoadingPreview(false);
    }

    const title = formData.title.trim() || 'Phiếu khảo sát ý kiến sinh viên';
    const deadlineText = formData.end_time
      ? formatSurveyDateTime(fromDateTimeLocalInput(formData.end_time))
      : '31/12/2026';
    const subject = `[Khảo sát DLU] Còn 1 ngày để hoàn thành: ${title}`;
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #d1d5db;border-radius:8px;overflow:hidden;background:#ffffff;">
        <div style="background:#1B4D3E;color:#ffffff;padding:18px 24px;">
          <div style="font-size:12px;color:#e5e7eb;">Trường Đại học Đà Lạt – Khoa Công nghệ Thông tin</div>
          <h2 style="margin:6px 0 0;font-size:17px;font-weight:700;">Nhắc hoàn thành phiếu khảo sát sinh viên</h2>
        </div>
        <div style="padding:24px;color:#1f2937;line-height:1.6;font-size:14px;">
          <p style="margin-top:0;">Xin chào <strong>Nguyễn Văn A</strong> (MSSV: 2312000),</p>
          <p>Bạn chưa hoàn thành phiếu khảo sát dưới đây:</p>
          <div style="background:#f8fafc;border-left:4px solid #1B4D3E;padding:14px 16px;border-radius:6px;margin:16px 0;">
            <div style="font-size:15px;font-weight:700;color:#111827;margin-bottom:6px;">${title}</div>
            <div style="font-size:13px;color:#374151;">Hạn chót: <strong>${deadlineText}</strong></div>
          </div>
          <p>Khi nộp phiếu, bạn có thể chọn gửi kèm danh tính hoặc gửi ẩn danh.</p>
          <div style="text-align:center;margin:22px 0;">
            <a href="#" style="background:#1B4D3E;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:6px;font-weight:700;display:inline-block;">Mở phiếu khảo sát</a>
          </div>
          <p style="font-size:13px;color:#4b5563;border-top:1px solid #e5e7eb;padding-top:14px;margin-bottom:0;">
            Khoa Công nghệ Thông tin – Trường Đại học Đà Lạt
          </p>
        </div>
      </div>
    `.trim();
    setPreviewData({ subject, html });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toastError('Vui lòng nhập tiêu đề khảo sát.');
      return;
    }

    if (formData.reminder_enabled && formData.reminder_offsets.length === 0) {
      toastError('Vui lòng chọn ít nhất 1 mốc nhắc hạn.');
      return;
    }

    const startIso = fromDateTimeLocalInput(formData.start_time);
    const endIso = fromDateTimeLocalInput(formData.end_time);
    if (startIso && endIso && new Date(endIso) <= new Date(startIso)) {
      toastError('Thời gian kết thúc (hạn chót) phải sau thời gian mở khảo sát.');
      return;
    }

    const payload = {
      ...formData,
      start_time: startIso,
      end_time: endIso,
      reminder_enabled: formData.reminder_enabled ? 1 : 0,
      reminder_offsets: formData.reminder_offsets.join(',')
    };

    setLoading(true);
    try {
      if (isEditing) {
        const res = await api.put(`/surveys/${id}`, payload);
        if (res.data.success) {
          success('Đã lưu thay đổi khảo sát.');
          navigate('/staff/surveys');
        }
      } else {
        const res = await api.post('/surveys', payload);
        if (res.data.success) {
          success('Đã tạo khảo sát. Tiếp tục thêm các câu hỏi.');
          navigate(`/staff/surveys/${res.data.data.id}/questions`);
        }
      }
    } catch (err) {
      toastError(err.response?.data?.message || 'Có lỗi xảy ra khi lưu thông tin khảo sát.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {/* Back button */}
      <Link
        to="/staff/surveys"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-dlu-primary transition mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Quay lại danh sách khảo sát</span>
      </Link>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-dlu-primary via-emerald-600 to-dlu-accent"></div>

        <div className="mb-6">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">
            {isEditing ? 'Chỉnh sửa Thông tin Khảo sát' : 'Tạo Đợt Khảo sát Mới'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Điền các thông số cơ bản, thời gian mở/đóng và phạm vi đối tượng sinh viên áp dụng.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Tiêu đề phiếu khảo sát <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="VD: Khảo sát mức độ hài lòng về chất lượng đào tạo HK1 (2025 - 2026)"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-dlu-royal transition font-medium"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Mô tả / Hướng dẫn sinh viên
            </label>
            <textarea
              rows={4}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Mô tả mục đích của đợt khảo sát, hướng dẫn sinh viên cách đánh giá..."
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-dlu-royal transition leading-relaxed"
            />
          </div>

          {/* Faculty and Anonymous Option */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Khoa / Phòng ban tổ chức
              </label>
              <select
                value={formData.faculty_id}
                onChange={(e) => setFormData({ ...formData, faculty_id: e.target.value ? Number(e.target.value) : '' })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-dlu-royal font-medium"
              >
                <option value="">Toàn trường (Không giới hạn Khoa)</option>
                {faculties.map((f) => (
                  <option key={f.id} value={f.id}>{f.name} ({f.code})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Tính năng ẩn danh
              </label>
              <label className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-100 transition">
                <input
                  type="checkbox"
                  checked={formData.is_anonymous}
                  onChange={(e) => setFormData({ ...formData, is_anonymous: e.target.checked })}
                  className="w-4 h-4 text-dlu-primary rounded focus:ring-dlu-royal"
                />
                <span className="text-xs font-semibold text-slate-700">
                  Ẩn danh sinh viên (Không lưu mã SV khi xuất báo cáo)
                </span>
              </label>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Thời gian mở khảo sát
              </label>
              <input
                type="datetime-local"
                value={formData.start_time}
                onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-dlu-royal"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Thời gian kết thúc (Đóng khảo sát)
              </label>
              <input
                type="datetime-local"
                value={formData.end_time}
                onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-dlu-royal"
              />
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <span className="text-[11px] font-semibold text-slate-500 mr-1">Gia hạn nhanh:</span>
                {[
                  { label: '+24 giờ', hours: 24 },
                  { label: '+3 ngày', hours: 72 },
                  { label: '+7 ngày', hours: 168 },
                  { label: '+30 ngày', hours: 720 }
                ].map((preset) => (
                  <button
                    key={preset.hours}
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        end_time: addHoursFromNowOrValue(prev.end_time, preset.hours)
                      }))
                    }
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-dlu-light hover:text-dlu-primary text-[11px] font-bold text-slate-700 transition cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
                {formData.end_time && (
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, end_time: '' }))}
                    className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-[11px] font-bold text-rose-700 transition cursor-pointer"
                  >
                    Xóa hạn
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Survey Status */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Trạng thái khảo sát
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-dlu-primary font-semibold text-slate-800"
            >
              <option value="PUBLISHED">Phát hành ngay (PUBLISHED - Sinh viên có thể thấy và làm bài)</option>
              <option value="DRAFT">Bản nháp (DRAFT - Đang biên soạn, chưa công khai)</option>
              {isEditing && <option value="CLOSED">Đã đóng (CLOSED - Kết thúc nhận phản hồi)</option>}
            </select>
          </div>

          {/* Nhắc hạn qua email */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Nhắc hạn qua email
                </h3>
                <p className="text-[11px] text-slate-500">
                  Hệ thống tự động nhắc sinh viên chưa làm theo từng mốc thời gian trước hạn chót.
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenPreviewEmail}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-dlu-primary" />
                <span>Xem trước email</span>
              </button>
            </div>

            <label className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer">
              <input
                type="checkbox"
                checked={formData.reminder_enabled}
                onChange={(e) => setFormData({ ...formData, reminder_enabled: e.target.checked })}
                className="w-4 h-4 text-dlu-primary rounded"
              />
              <span className="text-xs font-semibold text-slate-800">
                Tự động nhắc sinh viên chưa làm
              </span>
            </label>

            {formData.reminder_enabled && (
              <div className="flex flex-wrap items-center gap-3 pl-1">
                {PRESET_OFFSETS.map((preset) => {
                  const checked = formData.reminder_offsets.includes(preset.hours);
                  return (
                    <label
                      key={preset.hours}
                      className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                        checked
                          ? 'bg-emerald-50 border-dlu-primary/40 text-dlu-primary'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleReminderOffset(preset.hours)}
                        className="w-4 h-4 text-dlu-primary rounded"
                      />
                      <span>{preset.label}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Survey Target Audiences (Đối tượng áp dụng) */}
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Đối tượng áp dụng khảo sát
                </h3>
                <p className="text-[11px] text-slate-400">
                  Hệ thống sẽ lọc danh sách hiển thị cho sinh viên đúng Khoa, Lớp hoặc Khóa.
                </p>
              </div>

              <button
                type="button"
                onClick={addTarget}
                className="text-xs font-bold text-dlu-primary hover:text-dlu-royal bg-dlu-light px-3 py-1.5 rounded-lg transition"
              >
                + Thêm phạm vi
              </button>
            </div>

            <div className="space-y-3">
              {formData.targets.map((t, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-200">
                  <select
                    value={t.target_type}
                    onChange={(e) => handleTargetChange(idx, 'target_type', e.target.value)}
                    className="bg-white border border-slate-200 rounded-xl text-xs py-2 px-3 font-semibold text-slate-700"
                  >
                    <option value="ALL">Tất cả sinh viên (ALL)</option>
                    <option value="FACULTY">Theo Khoa</option>
                    <option value="CLASS">Theo Lớp (vd: CTK45)</option>
                    <option value="ACADEMIC_YEAR">Theo Khóa (vd: K45)</option>
                  </select>

                  {t.target_type !== 'ALL' && (
                    <input
                      type="text"
                      value={t.target_value}
                      onChange={(e) => handleTargetChange(idx, 'target_value', e.target.value)}
                      placeholder={
                        t.target_type === 'FACULTY' ? 'Mã khoa (vd: CNTT)' :
                        t.target_type === 'CLASS' ? 'Mã lớp (vd: CTK45)' : 'Khóa (vd: K45)'
                      }
                      className="flex-1 bg-white border border-slate-200 rounded-xl text-xs py-2 px-3 focus:outline-none focus:ring-2 focus:ring-dlu-royal font-medium"
                    />
                  )}

                  {formData.targets.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeTarget(idx)}
                      className="text-rose-500 hover:text-rose-700 text-xs font-bold px-2 py-1"
                    >
                      Xóa
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="pt-6 border-t border-slate-100 flex items-center justify-end gap-3">
            <Link
              to="/staff/surveys"
              className="px-5 py-3 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition"
            >
              Hủy bỏ
            </Link>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-dlu-primary text-white text-xs font-bold hover:bg-dlu-royal shadow-lg hover:shadow-xl transition disabled:opacity-50"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Save className="w-4 h-4 text-dlu-accent" />
                  <span>{isEditing ? 'Lưu thay đổi' : 'Tạo và tiếp tục thêm câu hỏi'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Modal Xem trước Email */}
      <Modal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title="Xem trước email nhắc hạn"
        maxWidth="max-w-2xl"
      >
        {loadingPreview ? (
          <div className="py-12 text-center text-xs text-slate-500">Đang tạo bản xem trước...</div>
        ) : (
          <div className="space-y-3">
            <div className="text-xs bg-slate-50 border border-slate-200 rounded-xl p-3">
              <span className="font-bold text-slate-500">Tiêu đề: </span>
              <span className="font-semibold text-slate-900">{previewData.subject}</span>
            </div>
            <iframe
              title="Xem trước nội dung email"
              srcDoc={previewData.html}
              className="w-full h-[420px] border border-slate-200 rounded-xl bg-white"
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
