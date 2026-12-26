import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import ReminderOffsetsEditor from '../../components/common/ReminderOffsetsEditor';
import QRModal from '../../components/survey/QRModal';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { 
  PlusCircle, 
  Search, 
  Filter, 
  BarChart3, 
  Edit3, 
  Copy, 
  Trash2, 
  QrCode, 
  CheckCircle,
  XCircle,
  ClipboardList,
  Bell,
  Mail,
  Send,
  Users,
  CheckCircle2,
  Clock,
  History,
  Settings,
  Save
} from 'lucide-react';
import {
  toDateTimeLocalInput,
  fromDateTimeLocalInput,
  addHoursFromNowOrValue,
  isDeadlineExpired,
  formatSurveyDateTime
} from '../../utils/dateTime';

export default function SurveyListPage() {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();

  const [surveys, setSurveys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedQRSurvey, setSelectedQRSurvey] = useState(null);

  // Reminder scanner & modal states
  const [scanningReminders, setScanningReminders] = useState(false);
  const [selectedReminderSurvey, setSelectedReminderSurvey] = useState(null);
  const [reminderDetails, setReminderDetails] = useState(null);
  const [loadingReminderDetails, setLoadingReminderDetails] = useState(false);
  const [sendingSurveyReminders, setSendingSurveyReminders] = useState(false);
  const [testReminderEmail, setTestReminderEmail] = useState('');
  const [sendingTestReminder, setSendingTestReminder] = useState(false);
  const [onlyShowFailedStudents, setOnlyShowFailedStudents] = useState(false);
  const [isEditingMilestones, setIsEditingMilestones] = useState(false);
  const [milestoneEnabledDraft, setMilestoneEnabledDraft] = useState(true);
  const [milestoneOffsetsDraft, setMilestoneOffsetsDraft] = useState([72, 24, 3]);
  const [savingMilestones, setSavingMilestones] = useState(false);

  // Quick deadline edit modal states
  const [deadlineModalSurvey, setDeadlineModalSurvey] = useState(null);
  const [deadlineForm, setDeadlineForm] = useState({
    start_time: '',
    end_time: '',
    status: 'PUBLISHED'
  });
  const [savingDeadline, setSavingDeadline] = useState(false);

  useEffect(() => {
    fetchSurveys();
  }, [statusFilter]);

  const fetchSurveys = async () => {
    setLoading(true);
    try {
      let url = '/surveys';
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (search) params.append('search', search);
      if (params.toString()) url += `?${params.toString()}`;

      const res = await api.get(url);
      if (res.data.success) {
        setSurveys(res.data.data);
      }
    } catch (error) {
      toastError('Không thể tải danh sách khảo sát.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchSurveys();
  };

  const handleDuplicate = async (surveyId) => {
    try {
      const res = await api.post(`/surveys/${surveyId}/duplicate`);
      if (res.data.success) {
        success('Đã nhân bản khảo sát thành bản nháp mới.');
        fetchSurveys();
      }
    } catch (error) {
      toastError(error.response?.data?.message || 'Lỗi nhân bản khảo sát.');
    }
  };

  const handleStatusChange = async (surveyId, newStatus) => {
    try {
      const res = await api.patch(`/surveys/${surveyId}/status`, { status: newStatus });
      if (res.data.success) {
        success(`Đã cập nhật trạng thái khảo sát thành "${newStatus}".`);
        fetchSurveys();
      }
    } catch (error) {
      toastError(error.response?.data?.message || 'Lỗi đổi trạng thái khảo sát.');
    }
  };

  const handleDelete = async (surveyId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa khảo sát này? Thao tác này không thể hoàn tác!')) {
      return;
    }

    try {
      const res = await api.delete(`/surveys/${surveyId}`);
      if (res.data.success) {
        success('Đã xóa khảo sát thành công.');
        fetchSurveys();
      }
    } catch (error) {
      toastError(error.response?.data?.message || 'Lỗi xóa khảo sát.');
    }
  };

  // Open Quick Deadline Edit Modal
  const openDeadlineModal = (survey) => {
    setDeadlineModalSurvey(survey);
    setDeadlineForm({
      start_time: toDateTimeLocalInput(survey.start_time),
      end_time: toDateTimeLocalInput(survey.end_time),
      status: survey.status || 'PUBLISHED'
    });
  };

  const handleSaveDeadline = async (e) => {
    e.preventDefault();
    if (!deadlineModalSurvey) return;

    const startIso = fromDateTimeLocalInput(deadlineForm.start_time);
    const endIso = fromDateTimeLocalInput(deadlineForm.end_time);
    if (startIso && endIso && new Date(endIso) <= new Date(startIso)) {
      toastError('Thời gian kết thúc (hạn chót) phải sau thời gian mở khảo sát.');
      return;
    }

    setSavingDeadline(true);
    try {
      const res = await api.put(`/surveys/${deadlineModalSurvey.id}`, {
        start_time: startIso,
        end_time: endIso,
        status: deadlineForm.status
      });
      if (res.data?.success) {
        success('Đã cập nhật thời hạn khảo sát.');
        setDeadlineModalSurvey(null);
        fetchSurveys();
      }
    } catch (error) {
      toastError(error.response?.data?.message || 'Không thể cập nhật thời hạn khảo sát.');
    } finally {
      setSavingDeadline(false);
    }
  };

  // Trigger automatic deadline reminder scanner
  const handleScanReminders = async () => {
    setScanningReminders(true);
    try {
      const res = await api.post('/reminders/scan');
      if (res.data?.success) {
        const sentCount =
          res.data.data?.total_emails_sent ??
          res.data.data?.emails_sent ??
          res.data.data?.sent_count ??
          0;
        success(
          res.data.message ||
            `Đã quét hạn khảo sát tự động và gửi ${sentCount} email nhắc nhở (@dlu.edu.vn)!`
        );
      }
    } catch (error) {
      toastError(error.response?.data?.message || 'Không thể thực hiện quét nhắc hạn tự động.');
    } finally {
      setScanningReminders(false);
    }
  };

  // Open Reminder Modal for a specific survey
  const openReminderModal = async (survey) => {
    setSelectedReminderSurvey(survey);
    setReminderDetails(null);
    setOnlyShowFailedStudents(false);
    setIsEditingMilestones(false);
    setTestReminderEmail(user?.email || '2312741@dlu.edu.vn');
    setLoadingReminderDetails(true);
    try {
      const res = await api.get(`/reminders/survey/${survey.id}`);
      if (res.data?.success) {
        setReminderDetails(res.data.data);
      }
    } catch (error) {
      toastError(error.response?.data?.message || 'Không thể tải dữ liệu nhắc hạn của khảo sát.');
    } finally {
      setLoadingReminderDetails(false);
    }
  };

  const handleStartEditMilestones = () => {
    const s = reminderDetails?.survey;
    const parsed = (s?.reminder_offsets || '72,24,3')
      .split(',')
      .map((x) => Number(x.trim()))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 720);
    setMilestoneEnabledDraft(s?.reminder_enabled !== 0);
    setMilestoneOffsetsDraft(parsed.length > 0 ? parsed.sort((a, b) => b - a) : [72, 24, 3]);
    setIsEditingMilestones(true);
  };

  const handleSaveMilestones = async () => {
    if (!selectedReminderSurvey) return;
    if (milestoneEnabledDraft && milestoneOffsetsDraft.length === 0) {
      toastError('Vui lòng chọn ít nhất 1 mốc nhắc hạn (giờ).');
      return;
    }

    setSavingMilestones(true);
    try {
      await api.put(`/surveys/${selectedReminderSurvey.id}`, {
        reminder_enabled: milestoneEnabledDraft ? 1 : 0,
        reminder_offsets: milestoneOffsetsDraft.join(',')
      });
      const refreshRes = await api.get(`/reminders/survey/${selectedReminderSurvey.id}`);
      if (refreshRes.data?.success) {
        setReminderDetails(refreshRes.data.data);
      }
      setIsEditingMilestones(false);
      fetchSurveys();
      success('Đã cập nhật cấu hình mốc nhắc hạn.');
    } catch (err) {
      toastError(err.response?.data?.message || 'Không thể lưu mốc nhắc hạn.');
    } finally {
      setSavingMilestones(false);
    }
  };

  // Send immediate reminder emails for pending students in selected survey
  const handleSendSurveyReminders = async () => {
    if (!selectedReminderSurvey) return;
    const recentCount = reminderDetails?.recently_reminded_24h_count || 0;
    if (recentCount > 0) {
      const confirmed = window.confirm(
        `Có ${recentCount} sinh viên đã nhận email nhắc trong 24 giờ qua. Vẫn gửi?`
      );
      if (!confirmed) return;
    }

    setSendingSurveyReminders(true);
    try {
      const res = await api.post(`/reminders/survey/${selectedReminderSurvey.id}/send`, {
        force: true
      });
      if (res.data?.success) {
        const sentCount =
          res.data.data?.emails_sent ??
          res.data.data?.sent_count ??
          0;
        success(
          res.data.message ||
            `Đã gửi ${sentCount} email nhắc nhở đến sinh viên chưa hoàn thành.`
        );
      } else {
        toastError(res.data?.message || 'Gửi email nhắc nhở gặp lỗi.');
      }
      const refreshRes = await api.get(`/reminders/survey/${selectedReminderSurvey.id}`);
      if (refreshRes.data?.success) {
        setReminderDetails(refreshRes.data.data);
      }
    } catch (error) {
      toastError(error.response?.data?.message || 'Lỗi khi gửi email nhắc nhở.');
    } finally {
      setSendingSurveyReminders(false);
    }
  };

  const handleSendTestReminder = async (e) => {
    e.preventDefault();
    if (!selectedReminderSurvey) return;
    if (!testReminderEmail.trim()) {
      toastError('Vui lòng nhập địa chỉ email nhận thử.');
      return;
    }

    setSendingTestReminder(true);
    try {
      const res = await api.post(`/reminders/survey/${selectedReminderSurvey.id}/test`, {
        email: testReminderEmail.trim()
      });
      if (res.data?.success) {
        success(res.data.message);
        const refreshRes = await api.get(`/reminders/survey/${selectedReminderSurvey.id}`);
        if (refreshRes.data?.success) {
          setReminderDetails(refreshRes.data.data);
        }
      } else {
        toastError(res.data?.message || 'Không thể gửi email thử.');
      }
    } catch (error) {
      toastError(error.response?.data?.message || 'Lỗi khi gửi email thử nghiệm.');
    } finally {
      setSendingTestReminder(false);
    }
  };

  return (
    <DashboardLayout
      title="QUẢN LÝ PHIẾU KHẢO SÁT CHẤT LƯỢNG"
      subtitle="Thiết lập nội dung khảo sát, phát hành biểu mẫu, sinh mã QR và theo dõi tỷ lệ phản hồi"
      actionButton={
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleScanReminders}
            disabled={scanningReminders}
            className="px-3.5 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition cursor-pointer disabled:opacity-50"
          >
            {scanningReminders ? (
              <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <Bell className="w-4 h-4" />
            )}
            <span>Quét & Nhắc hạn Tự động</span>
          </button>

          <Link
            to="/staff/surveys/create"
            className="px-4 py-2.5 bg-dlu-primary hover:bg-dlu-hover text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md transition"
          >
            <PlusCircle className="w-4 h-4 text-dlu-accent" />
            <span>Tạo khảo sát mới</span>
          </Link>
        </div>
      }
    >
      {/* Search and Filters */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="w-full sm:w-96 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm kiếm theo tiêu đề khảo sát..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-dlu-primary"
          />
        </form>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-dlu-primary w-full sm:w-auto"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="DRAFT">Bản nháp (DRAFT)</option>
            <option value="PUBLISHED">Đang mở (PUBLISHED)</option>
            <option value="CLOSED">Đã đóng (CLOSED)</option>
          </select>
        </div>
      </div>

      {/* Survey List Table / Cards */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center">
          <div className="w-10 h-10 border-4 border-dlu-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs text-slate-500 mt-3 font-semibold">Đang tải dữ liệu khảo sát...</p>
        </div>
      ) : surveys.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
            <ClipboardList className="w-8 h-8 text-dlu-primary" />
          </div>
          <h3 className="text-base font-bold text-slate-700">Chưa có khảo sát nào</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Bấm nút "Tạo khảo sát mới" để bắt đầu xây dựng biểu mẫu khảo sát ý kiến sinh viên.
          </p>
          <div className="mt-5">
            <Link
              to="/staff/surveys/create"
              className="inline-flex items-center gap-2 px-4 py-2 bg-dlu-primary text-white text-xs font-bold rounded-xl shadow"
            >
              <PlusCircle className="w-4 h-4 text-dlu-accent" />
              <span>Tạo khảo sát ngay</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {surveys.map((survey) => (
            <div
              key={survey.id}
              className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col gap-4"
            >
              <div className="w-full">
                <div className="flex flex-wrap items-center gap-2 mb-2.5">
                  <Badge status={survey.status} />
                  {survey.status === 'PUBLISHED' && isDeadlineExpired(survey.end_time) && (
                    <span className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full">
                      Đã hết hạn
                    </span>
                  )}
                  <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                    {survey.question_count} câu hỏi
                  </span>
                  <span className="text-[11px] font-bold text-dlu-primary bg-dlu-light px-2.5 py-0.5 rounded-full">
                    {survey.response_count} lượt nộp
                  </span>
                </div>

                <Link
                  to={`/analytics/${survey.id}`}
                  className="text-base sm:text-lg font-bold text-slate-900 hover:text-dlu-primary transition block mb-1.5"
                >
                  {survey.title}
                </Link>

                <p className="text-xs sm:text-sm text-slate-500 line-clamp-2 leading-relaxed mb-3">
                  {survey.description || 'Không có mô tả chi tiết.'}
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500 font-medium">
                  <span>Người tạo: <strong className="text-slate-700">{survey.creator_name}</strong></span>
                  <span className="text-slate-300">•</span>
                  <span>Đơn vị: <strong className="text-slate-700">{survey.faculty_name || 'Toàn trường'}</strong></span>
                  {(survey.start_time || survey.end_time) && (
                    <>
                      <span className="text-slate-300">•</span>
                      <button
                        type="button"
                        onClick={() => openDeadlineModal(survey)}
                        title="Bấm để chỉnh sửa nhanh thời hạn khảo sát"
                        className="inline-flex items-center gap-1.5 text-slate-600 hover:text-dlu-primary font-semibold underline decoration-dotted cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5 text-dlu-primary flex-shrink-0" />
                        <span>
                          {survey.start_time ? formatSurveyDateTime(survey.start_time) : 'Mở ngay'}
                          {' → '}
                          {survey.end_time ? formatSurveyDateTime(survey.end_time) : 'Không giới hạn'}
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3.5 border-t border-slate-100">
                <div className="flex flex-wrap items-center gap-2">
                  {/* QR Code */}
                  <button
                    onClick={() => setSelectedQRSurvey(survey)}
                    title="Xem mã QR & Link làm bài"
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <QrCode className="w-4 h-4 text-dlu-primary" />
                    <span>QR Code</span>
                  </button>

                  {/* Email Reminder Button for PUBLISHED surveys */}
                  {survey.status === 'PUBLISHED' && (
                    <button
                      type="button"
                      onClick={() => openReminderModal(survey)}
                      title="Quản lý & Gửi Email nhắc hạn cho sinh viên chưa làm"
                      className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Mail className="w-4 h-4 text-amber-700" />
                      <span>Nhắc hạn Email</span>
                    </button>
                  )}

                  {/* Edit Survey Deadline Quick Modal */}
                  <button
                    type="button"
                    onClick={() => openDeadlineModal(survey)}
                    title="Chỉnh sửa / gia hạn thời gian khảo sát"
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Clock className="w-4 h-4 text-dlu-primary" />
                    <span>Sửa hạn</span>
                  </button>

                  {/* Edit Survey Full Info */}
                  <Link
                    to={`/staff/surveys/${survey.id}/edit`}
                    title="Chỉnh sửa thông tin, hạn chót & đối tượng khảo sát"
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                  >
                    <Settings className="w-4 h-4 text-slate-600" />
                    <span>Chỉnh sửa</span>
                  </Link>

                  {/* Edit Questions */}
                  <Link
                    to={`/staff/surveys/${survey.id}/questions`}
                    title="Thiết kế câu hỏi"
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                  >
                    <Edit3 className="w-4 h-4 text-slate-600" />
                    <span>Bộ câu hỏi</span>
                  </Link>

                  {/* Analytics */}
                  <Link
                    to={`/analytics/${survey.id}`}
                    title="Xem thống kê & biểu đồ"
                    className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-emerald-200"
                  >
                    <BarChart3 className="w-4 h-4 text-emerald-600" />
                    <span>Báo cáo</span>
                  </Link>

                  {/* Duplicate */}
                  <button
                    onClick={() => handleDuplicate(survey.id)}
                    title="Nhân bản khảo sát này"
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-4 h-4 text-slate-500" />
                    <span>Nhân bản</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {/* Publish / Close */}
                  {survey.status === 'DRAFT' && (
                    <button
                      onClick={() => handleStatusChange(survey.id, 'PUBLISHED')}
                      className="px-3 py-2 bg-dlu-primary hover:bg-dlu-hover text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <CheckCircle className="w-4 h-4 text-dlu-accent" />
                      <span>Mở khảo sát</span>
                    </button>
                  )}

                  {survey.status === 'PUBLISHED' && (
                    <button
                      onClick={() => handleStatusChange(survey.id, 'CLOSED')}
                      className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4 text-amber-700" />
                      <span>Đóng khảo sát</span>
                    </button>
                  )}

                  {/* Delete */}
                  <button
                    onClick={() => handleDelete(survey.id)}
                    title="Xóa khảo sát"
                    className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* QR Code Modal */}
      {selectedQRSurvey && (
        <QRModal
          survey={selectedQRSurvey}
          isOpen={!!selectedQRSurvey}
          onClose={() => setSelectedQRSurvey(null)}
        />
      )}

      {/* Email Reminder Management Modal */}
      <Modal
        isOpen={!!selectedReminderSurvey}
        onClose={() => setSelectedReminderSurvey(null)}
        title={`Nhắc hạn Email (@dlu.edu.vn): ${selectedReminderSurvey?.title || ''}`}
        maxWidth="max-w-3xl"
      >
        {loadingReminderDetails ? (
          <div className="py-12 text-center">
            <div className="w-9 h-9 border-4 border-dlu-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-xs text-slate-500 mt-3 font-semibold">
              Đang kiểm tra danh sách sinh viên chưa hoàn thành khảo sát...
            </p>
          </div>
        ) : reminderDetails ? (() => {
          const schedule = reminderDetails.schedule || [];
          const upcomingMilestone = schedule.find((m) => m.status === 'UPCOMING');
          const offsetText = schedule.map((m) => m.label).join(', ');
          const formatShortDt = (iso) => {
            if (!iso) return '';
            const d = new Date(iso);
            if (Number.isNaN(d.getTime())) return '';
            return d.toLocaleString('vi-VN', {
              timeZone: 'Asia/Ho_Chi_Minh',
              hour: '2-digit',
              minute: '2-digit',
              day: '2-digit',
              month: '2-digit',
              hour12: false
            });
          };
          const formatOffsetBadge = (hours) => {
            if (!hours) return '';
            return hours >= 24 && hours % 24 === 0 ? `${hours / 24} ngày` : `${hours} giờ`;
          };
          const allPending = reminderDetails.pending_students || [];
          const visiblePending = onlyShowFailedStudents
            ? allPending.filter((st) => st.last_status === 'FAILED')
            : allPending;

          return (
          <div className="space-y-5">
            {/* Trạng thái nhắc tự động theo mốc */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  {reminderDetails.survey?.reminder_enabled !== 0 ? (
                    <span>
                      Nhắc tự động: <strong>đang bật</strong> — mốc {offsetText || '3 ngày, 1 ngày, 3 giờ'} trước hạn.
                      {upcomingMilestone?.scheduled_at
                        ? ` Lần nhắc tiếp theo: ${formatShortDt(upcomingMilestone.scheduled_at)} (mốc ${upcomingMilestone.label}).`
                        : ' Chưa có mốc sắp chạy.'}
                    </span>
                  ) : (
                    <span>Nhắc tự động: <strong>đang tắt</strong>.</span>
                  )}
                </div>
                {(user?.role === 'ADMIN' || reminderDetails.survey?.created_by === user?.id) && !isEditingMilestones && (
                  <button
                    type="button"
                    onClick={handleStartEditMilestones}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-bold transition cursor-pointer whitespace-nowrap flex-shrink-0"
                  >
                    <Settings className="w-3.5 h-3.5 text-dlu-primary" />
                    <span>Chỉnh mốc nhắc</span>
                  </button>
                )}
              </div>

              {isEditingMilestones && (
                <div className="pt-3 border-t border-slate-200 space-y-3">
                  <ReminderOffsetsEditor
                    enabled={milestoneEnabledDraft}
                    onToggleEnabled={setMilestoneEnabledDraft}
                    offsets={milestoneOffsetsDraft}
                    onChangeOffsets={setMilestoneOffsetsDraft}
                    onValidationError={toastError}
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingMilestones(false)}
                      disabled={savingMilestones}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveMilestones}
                      disabled={savingMilestones}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-dlu-primary hover:bg-dlu-hover text-white text-xs font-bold shadow-sm transition cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savingMilestones ? 'Đang lưu...' : 'Lưu mốc nhắc'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* KPI Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-dlu-primary flex items-center justify-center flex-shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Thuộc đối tượng</div>
                  <div className="text-xl font-black text-slate-900">
                    {reminderDetails.total_eligible ?? 0}
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-emerald-700 uppercase">Đã nộp</div>
                  <div className="text-xl font-black text-emerald-800">
                    {reminderDetails.submitted_count ?? 0}
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-amber-800 uppercase">Chưa nộp</div>
                  <div className="text-xl font-black text-amber-900">
                    {reminderDetails.pending_count ?? allPending.length}
                  </div>
                </div>
              </div>
            </div>

            {/* Action bar to send reminder emails */}
            <div className="p-4 rounded-2xl bg-dlu-light/60 border border-dlu-primary/20 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-slate-700 leading-relaxed">
                  <div className="font-bold text-dlu-primary flex flex-wrap items-center gap-2">
                    <span className="flex items-center gap-1.5">
                      <Mail className="w-4 h-4" />
                      <span>Gửi email nhắc hạn</span>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        reminderDetails.delivery_mode && reminderDetails.delivery_mode !== 'SIMULATED'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {reminderDetails.delivery_mode_label || (reminderDetails.delivery_mode === 'SIMULATED' ? 'Mô phỏng' : reminderDetails.delivery_mode)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Gửi thông báo nhắc hạn trực tiếp tới địa chỉ email @dlu.edu.vn của các sinh viên đang học chưa nộp phiếu.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSendSurveyReminders}
                  disabled={sendingSurveyReminders || (allPending.length === 0)}
                  className="px-4 py-2.5 rounded-xl bg-dlu-primary hover:bg-dlu-hover text-white text-xs font-bold shadow flex items-center justify-center gap-2 flex-shrink-0 transition cursor-pointer disabled:opacity-50"
                >
                  {sendingSurveyReminders ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <Send className="w-4 h-4 text-dlu-accent" />
                  )}
                  <span>Gửi nhắc ngay</span>
                </button>
              </div>

              {/* Form gửi email thử nghiệm */}
              <form onSubmit={handleSendTestReminder} className="pt-3 border-t border-dlu-primary/15 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="email"
                  value={testReminderEmail}
                  onChange={(e) => setTestReminderEmail(e.target.value)}
                  placeholder="Nhập email muốn nhận thử (mặc định: 2312741@dlu.edu.vn)"
                  className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-dlu-primary"
                />
                {testReminderEmail.trim().toLowerCase() !== '2312741@dlu.edu.vn' && (
                  <button
                    type="button"
                    onClick={() => setTestReminderEmail('2312741@dlu.edu.vn')}
                    className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex-shrink-0 transition cursor-pointer"
                  >
                    2312741@dlu.edu.vn
                  </button>
                )}
                <button
                  type="submit"
                  disabled={sendingTestReminder}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-dlu-primary/40 text-dlu-primary text-xs font-bold flex items-center justify-center gap-1.5 flex-shrink-0 transition cursor-pointer disabled:opacity-50"
                >
                  {sendingTestReminder ? (
                    <div className="w-3.5 h-3.5 border-2 border-dlu-primary border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>Gửi mail thử</span>
                </button>
              </form>
            </div>

            {/* Pending Students Table */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-dlu-primary" />
                  <span>Sinh viên chưa nộp ({visiblePending.length})</span>
                </h4>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyShowFailedStudents}
                    onChange={(e) => setOnlyShowFailedStudents(e.target.checked)}
                    className="w-3.5 h-3.5 text-dlu-primary rounded"
                  />
                  <span>Chỉ xem gửi lỗi</span>
                </label>
              </div>

              {visiblePending.length > 0 ? (
                <div className="border border-slate-200 rounded-2xl overflow-hidden max-h-56 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold sticky top-0">
                      <tr>
                        <th className="py-2.5 px-3">MSSV</th>
                        <th className="py-2.5 px-3">Họ tên</th>
                        <th className="py-2.5 px-3">Lớp</th>
                        <th className="py-2.5 px-3 text-center">Số lần đã nhắc</th>
                        <th className="py-2.5 px-3">Lần gần nhất</th>
                        <th className="py-2.5 px-3">Kết quả</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visiblePending.map((st) => {
                        const resultMeta =
                          st.last_status === 'SENT'
                            ? { label: 'Đã gửi', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                            : st.last_status === 'FAILED'
                            ? { label: 'Lỗi', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
                            : st.last_status === 'SIMULATED'
                            ? { label: 'Mô phỏng', cls: 'bg-amber-50 text-amber-800 border-amber-200' }
                            : null;
                        return (
                          <tr key={st.id || st.email} className="hover:bg-slate-50/80">
                            <td className="py-2 px-3 font-bold text-dlu-primary">
                              {st.student_code || '—'}
                            </td>
                            <td className="py-2 px-3 font-semibold text-slate-800">
                              {st.full_name}
                            </td>
                            <td className="py-2 px-3 text-slate-600">
                              {st.class_name || '—'}
                            </td>
                            <td className="py-2 px-3 text-center">
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                {st.reminder_count ?? 0} lần
                              </span>
                            </td>
                            <td className="py-2 px-3 text-slate-500">
                              {st.last_reminded_at ? formatShortDt(st.last_reminded_at) : '—'}
                            </td>
                            <td className="py-2 px-3">
                              {resultMeta ? (
                                <span
                                  title={st.last_error || ''}
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${resultMeta.cls}`}
                                >
                                  {resultMeta.label}
                                </span>
                              ) : (
                                <span className="text-slate-400">Chưa gửi</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-bold text-center">
                  {onlyShowFailedStudents
                    ? 'Không có sinh viên nào gặp lỗi gửi email.'
                    : 'Tất cả sinh viên thuộc đối tượng đều đã hoàn thành khảo sát này.'}
                </div>
              )}
            </div>

            {/* History of recent reminder emails */}
            <div>
              <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                <History className="w-4 h-4 text-dlu-primary" />
                <span>Lịch sử gửi gần đây ({reminderDetails.recent_reminders?.length || 0})</span>
              </h4>

              {reminderDetails.recent_reminders && reminderDetails.recent_reminders.length > 0 ? (
                <div className="border border-slate-200 rounded-2xl overflow-hidden max-h-48 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold sticky top-0">
                      <tr>
                        <th className="py-2 px-3">Email nhận</th>
                        <th className="py-2 px-3">Thời gian gửi</th>
                        <th className="py-2 px-3">Nguồn</th>
                        <th className="py-2 px-3">Kết quả</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {reminderDetails.recent_reminders.map((log, idx) => {
                        const isAuto =
                          log.trigger_type === 'AUTO_CRON' ||
                          log.reminder_type === 'AUTO_DEADLINE' ||
                          log.type === 'AUTO';
                        const statusStyle =
                          log.status === 'SENT'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : log.status === 'FAILED'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200';
                        const statusLabel =
                          log.status === 'SENT'
                            ? 'Đã gửi'
                            : log.status === 'FAILED'
                            ? 'Lỗi'
                            : 'Mô phỏng';
                        const sourceLabel = isAuto
                          ? (log.offset_hours ? `Tự động (mốc ${formatOffsetBadge(log.offset_hours)})` : 'Tự động')
                          : `Thủ công – ${log.sender_name || 'Cán bộ'}`;

                        return (
                          <tr key={log.id || idx} className="hover:bg-slate-50/80">
                            <td className="py-2 px-3 text-[11px] text-slate-800">
                              {log.recipient_email || log.email}
                            </td>
                            <td className="py-2 px-3 text-slate-500">
                              {log.sent_at ? formatSurveyDateTime(log.sent_at) : '—'}
                            </td>
                            <td className="py-2 px-3 text-slate-700 font-medium">
                              {sourceLabel}
                            </td>
                            <td className="py-2 px-3">
                              <span
                                title={log.error_message || ''}
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusStyle}`}
                              >
                                {statusLabel}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-500 text-center italic">
                  Chưa có lịch sử gửi email nhắc hạn cho khảo sát này.
                </div>
              )}
            </div>
          </div>
          );
        })() : (
          <div className="py-6 text-center text-xs text-slate-500">
            Không có dữ liệu nhắc hạn.
          </div>
        )}
      </Modal>

      {/* Quick Deadline Edit Modal */}
      <Modal
        isOpen={!!deadlineModalSurvey}
        onClose={() => setDeadlineModalSurvey(null)}
        title={`Chỉnh sửa Thời hạn: ${deadlineModalSurvey?.title || ''}`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveDeadline} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Thời gian mở khảo sát
              </label>
              <input
                type="datetime-local"
                value={deadlineForm.start_time}
                onChange={(e) => setDeadlineForm({ ...deadlineForm, start_time: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-dlu-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Hạn chót (Đóng khảo sát)
              </label>
              <input
                type="datetime-local"
                value={deadlineForm.end_time}
                onChange={(e) => setDeadlineForm({ ...deadlineForm, end_time: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-dlu-primary"
              />
            </div>
          </div>

          <div>
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
              Gia hạn nhanh từ hiện tại / hạn hiện có:
            </div>
            <div className="flex flex-wrap gap-2">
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
                    setDeadlineForm((prev) => ({
                      ...prev,
                      end_time: addHoursFromNowOrValue(prev.end_time, preset.hours),
                      status: prev.status === 'CLOSED' ? 'PUBLISHED' : prev.status
                    }))
                  }
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-dlu-light hover:text-dlu-primary text-xs font-bold text-slate-700 transition cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
              {deadlineForm.end_time && (
                <button
                  type="button"
                  onClick={() => setDeadlineForm((prev) => ({ ...prev, end_time: '' }))}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700 transition cursor-pointer"
                >
                  Không giới hạn
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Trạng thái khảo sát
            </label>
            <select
              value={deadlineForm.status}
              onChange={(e) => setDeadlineForm({ ...deadlineForm, status: e.target.value })}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-dlu-primary"
            >
              <option value="PUBLISHED">PUBLISHED — Đang mở cho sinh viên làm bài</option>
              <option value="DRAFT">DRAFT — Bản nháp</option>
              <option value="CLOSED">CLOSED — Đã đóng</option>
            </select>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
            {deadlineModalSurvey && (
              <Link
                to={`/staff/surveys/${deadlineModalSurvey.id}/edit`}
                className="text-xs font-bold text-dlu-primary hover:underline"
              >
                Mở trang chỉnh sửa đầy đủ →
              </Link>
            )}
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={() => setDeadlineModalSurvey(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingDeadline}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-dlu-primary hover:bg-dlu-hover text-white text-xs font-bold shadow transition disabled:opacity-50 cursor-pointer"
              >
                {savingDeadline ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Save className="w-4 h-4 text-dlu-accent" />
                    <span>Lưu thời hạn</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
