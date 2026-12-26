import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import Modal from '../../components/common/Modal';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { formatSurveyDateTime } from '../../utils/dateTime';
import { Activity, BarChart3, Bell, Database, Download, Play, RefreshCw, Trash2, Upload } from 'lucide-react';

const SURVEY_STATUS_META = {
  PUBLISHED: { label: 'Đang mở', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  CLOSED: { label: 'Đã đóng', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  DRAFT: { label: 'Nháp', cls: 'bg-amber-50 text-amber-800 border-amber-200' }
};

const JOB_STATUS_META = {
  SUCCESS: { label: 'Thành công', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  PARTIAL: { label: 'Lỗi một phần', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  FAILED: { label: 'Thất bại', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  RUNNING: { label: 'Đang chạy', cls: 'bg-blue-50 text-blue-700 border-blue-200' }
};

export default function SystemStatusPage() {
  const { success, error: toastError } = useToast();

  const [statusData, setStatusData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [sendingAlert, setSendingAlert] = useState(false);
  const [selectedError, setSelectedError] = useState(null);
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [generatingDemo, setGeneratingDemo] = useState(false);
  const [demoResult, setDemoResult] = useState(null);
  const [downloadingBackup, setDownloadingBackup] = useState(false);
  const [restoreFile, setRestoreFile] = useState(null);
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [restoringDb, setRestoringDb] = useState(false);
  const [clearingErrors, setClearingErrors] = useState(false);
  const restoreInputRef = useRef(null);

  useEffect(() => {
    fetchStatus();
  }, []);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const res = await api.get('/system/status');
      if (res.data?.success) {
        setStatusData(res.data.data);
      }
    } catch (err) {
      toastError(err.response?.data?.message || 'Không thể tải tình trạng hệ thống.');
    } finally {
      setLoading(false);
    }
  };

  const handleScanNow = async () => {
    setScanning(true);
    try {
      const res = await api.post('/reminders/scan');
      if (res.data?.success) {
        success(res.data.message || 'Đã chạy quét nhắc hạn.');
        await fetchStatus();
      }
    } catch (err) {
      toastError(err.response?.data?.message || 'Không thể chạy quét nhắc hạn.');
    } finally {
      setScanning(false);
    }
  };

  const handleTestAlert = async () => {
    setSendingAlert(true);
    try {
      const res = await api.post('/system/test-alert');
      if (res.data?.success) {
        if (res.data.data?.has_target && !res.data.data?.delivery_failed) {
          success(res.data.message);
        } else {
          toastError(res.data.message);
        }
      }
    } catch (err) {
      toastError(err.response?.data?.message || 'Không thể gửi cảnh báo thử.');
    } finally {
      setSendingAlert(false);
    }
  };

  const handleClearErrors = async () => {
    setClearingErrors(true);
    try {
      const res = await api.delete('/system/errors');
      if (res.data?.success) {
        success(res.data.message || 'Đã xóa nhật ký lỗi hệ thống.');
        await fetchStatus();
      }
    } catch (err) {
      toastError(err.response?.data?.message || 'Không thể xóa nhật ký lỗi hệ thống.');
    } finally {
      setClearingErrors(false);
    }
  };

  const handleGenerateDemoData = async () => {
    setGeneratingDemo(true);
    try {
      const res = await api.post('/system/generate-demo-data');
      if (res.data?.success) {
        setDemoResult(res.data.data);
        setShowDemoModal(false);
        success(res.data.message);
      }
    } catch (err) {
      toastError(err.response?.data?.message || 'Không thể tạo khảo sát & dữ liệu phản hồi mẫu.');
    } finally {
      setGeneratingDemo(false);
    }
  };

  const handleDownloadBackup = async () => {
    setDownloadingBackup(true);
    try {
      const res = await api.get('/system/backup-db', { responseType: 'blob' });
      const disposition = res.headers?.['content-disposition'] || '';
      const match = disposition.match(/filename="?([^";]+)"?/i);
      const filename = match ? match[1] : 'dlu_survey_backup.db';
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/octet-stream' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      success(`Đã tải bản sao lưu CSDL: ${filename}`);
    } catch (err) {
      toastError(err.response?.data?.message || 'Không thể tải bản sao lưu CSDL.');
    } finally {
      setDownloadingBackup(false);
    }
  };

  const handleRestoreFileSelected = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreFile(file);
    setShowRestoreModal(true);
    e.target.value = '';
  };

  const handleConfirmRestoreDb = async () => {
    if (!restoreFile) return;
    setRestoringDb(true);
    try {
      const formData = new FormData();
      formData.append('file', restoreFile);
      const res = await api.post('/system/restore-db', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data?.success) {
        setShowRestoreModal(false);
        setRestoreFile(null);
        success(res.data.message || 'Đã khôi phục CSDL thành công.');
        await fetchStatus();
      }
    } catch (err) {
      toastError(err.response?.data?.message || 'Không thể khôi phục cơ sở dữ liệu từ file tải lên.');
    } finally {
      setRestoringDb(false);
    }
  };

  return (
    <DashboardLayout
      title="Tình trạng hệ thống"
      subtitle="Theo dõi tác vụ quét nhắc hạn tự động, cấu hình gửi email và nhật ký lỗi nền."
      actionButton={
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={fetchStatus}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={handleScanNow}
            disabled={scanning}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-dlu-primary hover:bg-dlu-hover text-white text-xs font-bold shadow transition cursor-pointer disabled:opacity-50"
          >
            <Play className="w-4 h-4 text-dlu-accent" />
            <span>{scanning ? 'Đang quét...' : 'Chạy quét ngay'}</span>
          </button>

          <button
            type="button"
            onClick={handleTestAlert}
            disabled={sendingAlert}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold shadow-sm transition cursor-pointer disabled:opacity-50"
          >
            <Bell className="w-4 h-4" />
            <span>{sendingAlert ? 'Đang gửi...' : 'Gửi cảnh báo thử'}</span>
          </button>
        </div>
      }
    >
      {loading && !statusData ? (
        <div className="py-20 text-center">
          <div className="w-10 h-10 border-4 border-dlu-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-500 mt-3 font-semibold">Đang kiểm tra trạng thái hệ thống...</p>
        </div>
      ) : statusData ? (
        <div className="space-y-6">
          {/* Thông tin tổng quan */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold text-slate-500 uppercase mb-1">Nhà cung cấp email</div>
              <div className="text-base font-black text-dlu-primary">{statusData.mail_provider}</div>
              <div className="text-xs text-slate-600 mt-1">{statusData.mail_provider_label}</div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold text-slate-500 uppercase mb-1">Lần quét gần nhất</div>
              {statusData.last_scan ? (
                <>
                  <div className="text-base font-bold text-slate-900">
                    {formatSurveyDateTime(statusData.last_scan.finished_at || statusData.last_scan.started_at)}
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    Trạng thái: <strong>{JOB_STATUS_META[statusData.last_scan.status]?.label || statusData.last_scan.status}</strong>
                  </div>
                </>
              ) : (
                <div className="text-sm text-slate-500">Chưa có lượt quét nào</div>
              )}
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold text-slate-500 uppercase mb-1">Lần quét tiếp theo</div>
              <div className="text-base font-bold text-slate-900">
                {statusData.next_run_at ? formatSurveyDateTime(statusData.next_run_at) : 'Theo lịch 15 phút/lần'}
              </div>
              <div className="text-xs text-slate-600 mt-1">
                Cảnh báo: {statusData.alert_configured?.email ? 'Email đã bật' : 'Chưa đặt ALERT_EMAILS'}
                {statusData.alert_configured?.webhook ? ' · Webhook đã bật' : ''}
              </div>
            </div>
          </div>

          {/* Bảng 20 lượt quét gần nhất */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
              <Activity className="w-4 h-4 text-dlu-primary" />
              <h2 className="text-sm font-bold text-slate-900">
                20 lượt quét nhắc hạn gần nhất ({statusData.job_runs?.length || 0})
              </h2>
            </div>

            {statusData.job_runs && statusData.job_runs.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                      <th className="py-3 px-4">Thời gian bắt đầu</th>
                      <th className="py-3 px-4">Trạng thái</th>
                      <th className="py-3 px-4 text-center">Số phiếu</th>
                      <th className="py-3 px-4 text-center">Email gửi</th>
                      <th className="py-3 px-4 text-center">Email lỗi</th>
                      <th className="py-3 px-4">Ghi chú</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {statusData.job_runs.map((run) => {
                      const meta = JOB_STATUS_META[run.status] || JOB_STATUS_META.RUNNING;
                      return (
                        <tr key={run.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 text-slate-700 font-medium">
                            {formatSurveyDateTime(run.started_at)}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.cls}`}>
                              {meta.label}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center tabular-nums">{run.surveys_checked ?? 0}</td>
                          <td className="py-3 px-4 text-center tabular-nums font-semibold text-emerald-700">{run.emails_sent ?? 0}</td>
                          <td className="py-3 px-4 text-center tabular-nums font-semibold text-rose-700">{run.emails_failed ?? 0}</td>
                          <td className="py-3 px-4 text-slate-500 max-w-xs truncate" title={run.error_message || ''}>
                            {run.error_message || '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-slate-500">Chưa có lượt quét nào được ghi nhận.</div>
            )}
          </div>

          {/* Bảng 50 lỗi gần nhất */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  50 lỗi hệ thống gần nhất ({statusData.system_errors?.length || 0})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">Bấm vào một dòng để xem chi tiết kỹ thuật.</p>
              </div>
              {statusData.system_errors && statusData.system_errors.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearErrors}
                  disabled={clearingErrors}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{clearingErrors ? 'Đang xóa...' : 'Xóa nhật ký lỗi'}</span>
                </button>
              )}
            </div>

            {statusData.system_errors && statusData.system_errors.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                      <th className="py-3 px-4">Thời gian</th>
                      <th className="py-3 px-4">Nguồn</th>
                      <th className="py-3 px-4">Thông báo lỗi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {statusData.system_errors.map((errItem) => (
                      <tr
                        key={errItem.id}
                        onClick={() => setSelectedError(errItem)}
                        className="hover:bg-slate-50 cursor-pointer transition"
                      >
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                          {formatSurveyDateTime(errItem.created_at)}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            {errItem.source}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">
                          {errItem.message}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-slate-500">Chưa ghi nhận lỗi hệ thống nào.</div>
            )}
          </div>

          {/* Tạo khảo sát & dữ liệu phản hồi mẫu theo danh sách sinh viên */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-dlu-primary" />
                  <h2 className="text-sm font-bold text-slate-900">
                    Tạo khảo sát & dữ liệu phản hồi mẫu theo danh sách sinh viên
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Tạo 4 khảo sát thực tế (bao gồm cả khảo sát bắt buộc ẩn danh) và bổ sung lượt nộp công khai lẫn ẩn danh từ toàn bộ sinh viên đang học hiện có. Không ghi đè phản hồi cũ.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDemoModal(true)}
                disabled={generatingDemo}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-dlu-primary hover:bg-dlu-hover text-white text-xs font-bold shadow-sm transition cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <Database className="w-4 h-4 text-dlu-accent" />
                <span>{generatingDemo ? 'Đang khởi tạo...' : 'Tạo khảo sát & kết quả mẫu'}</span>
              </button>
            </div>

            {demoResult && (
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[11px] font-bold text-slate-500">SV đang học</div>
                    <div className="text-lg font-black text-slate-900 tabular-nums">{demoResult.total_studying_students}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[11px] font-bold text-slate-500">Khảo sát mới</div>
                    <div className="text-lg font-black text-dlu-primary tabular-nums">{demoResult.surveys_created}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                    <div className="text-[11px] font-bold text-emerald-700">Phản hồi công khai (+)</div>
                    <div className="text-lg font-black text-emerald-800 tabular-nums">{demoResult.public_responses_added}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                    <div className="text-[11px] font-bold text-amber-800">Phản hồi ẩn danh (+)</div>
                    <div className="text-lg font-black text-amber-900 tabular-nums">{demoResult.anonymous_responses_added}</div>
                  </div>
                </div>

                {demoResult.details && demoResult.details.length > 0 && (
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                          <th className="py-2.5 px-4">Khảo sát</th>
                          <th className="py-2.5 px-3">Trạng thái</th>
                          <th className="py-2.5 px-3 text-center">Mới thêm</th>
                          <th className="py-2.5 px-3 text-center">Tổng lượt</th>
                          <th className="py-2.5 px-3 text-center">Công khai</th>
                          <th className="py-2.5 px-3 text-center">Ẩn danh</th>
                          <th className="py-2.5 px-3 text-right">Thống kê</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {demoResult.details.map((item) => {
                          const sMeta = SURVEY_STATUS_META[item.status] || SURVEY_STATUS_META.PUBLISHED;
                          return (
                            <tr key={item.survey_id} className="hover:bg-slate-50/70">
                              <td className="py-2.5 px-4 font-semibold text-slate-900 max-w-sm">
                                <div>{item.title}</div>
                                {item.forced_anonymous && (
                                  <span className="inline-block mt-0.5 text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                                    Ẩn danh bắt buộc
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${sMeta.cls}`}>
                                  {sMeta.label}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-center tabular-nums font-bold text-dlu-primary">
                                +{item.added_responses}
                              </td>
                              <td className="py-2.5 px-3 text-center tabular-nums font-bold text-slate-900">
                                {item.total_responses}
                              </td>
                              <td className="py-2.5 px-3 text-center tabular-nums text-emerald-700">
                                {item.total_public}
                              </td>
                              <td className="py-2.5 px-3 text-center tabular-nums text-amber-800">
                                {item.total_anonymous}
                              </td>
                              <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                <Link
                                  to={`/staff/surveys/${item.survey_id}/analytics`}
                                  className="inline-flex items-center gap-1 text-dlu-primary hover:underline font-bold"
                                >
                                  <BarChart3 className="w-3.5 h-3.5" />
                                  <span>Xem biểu đồ</span>
                                </Link>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sao lưu & Khôi phục cơ sở dữ liệu (SQLite .db) */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Download className="w-4 h-4 text-dlu-primary" />
                  <h2 className="text-sm font-bold text-slate-900">
                    Sao lưu & Khôi phục cơ sở dữ liệu (SQLite .db)
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                  Tải toàn bộ danh sách sinh viên, khảo sát và kết quả thành 1 file <span className="font-mono font-semibold text-slate-700">.db</span> dự phòng. Khi Render gói miễn phí khởi động lại hoặc deploy mới làm trống dữ liệu, bạn chỉ cần tải lên lại file này để khôi phục nguyên trạng trong vài giây.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadBackup}
                  disabled={downloadingBackup}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-dlu-primary hover:bg-dlu-hover text-white text-xs font-bold shadow-sm transition cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  <Download className="w-4 h-4 text-dlu-accent" />
                  <span>{downloadingBackup ? 'Đang xuất...' : 'Tải bản sao lưu (.db)'}</span>
                </button>
                <input
                  ref={restoreInputRef}
                  type="file"
                  accept=".db,.sqlite,.sqlite3"
                  onChange={handleRestoreFileSelected}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => restoreInputRef.current?.click()}
                  disabled={restoringDb}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold shadow-sm transition cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  <Upload className="w-4 h-4 text-dlu-primary" />
                  <span>{restoringDb ? 'Đang khôi phục...' : 'Khôi phục từ file (.db)'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <Modal
        isOpen={showRestoreModal}
        onClose={() => {
          if (!restoringDb) {
            setShowRestoreModal(false);
            setRestoreFile(null);
          }
        }}
        title="Xác nhận khôi phục cơ sở dữ liệu"
        maxWidth="max-w-lg"
      >
        <div className="space-y-4 text-xs text-slate-700">
          <p className="leading-relaxed">
            Thao tác này sẽ <strong>thay thế toàn bộ dữ liệu hiện tại</strong> (danh sách sinh viên, khảo sát, câu hỏi, phản hồi và nhật ký) bằng nội dung trong file sao lưu:
          </p>
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 font-mono text-amber-900 break-all">
            {restoreFile?.name || '—'}
          </div>
          <p className="text-[11px] text-slate-500">
            Hệ thống sẽ kiểm tra cấu trúc bảng và đảm bảo file có ít nhất 1 tài khoản Quản trị viên hoạt động trước khi ghi đè trong 1 transaction an toàn.
          </p>
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => {
                setShowRestoreModal(false);
                setRestoreFile(null);
              }}
              disabled={restoringDb}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 font-bold hover:bg-slate-50 transition cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirmRestoreDb}
              disabled={restoringDb}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-sm transition cursor-pointer disabled:opacity-50"
            >
              {restoringDb ? 'Đang khôi phục...' : 'Xác nhận khôi phục'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showDemoModal}
        onClose={() => !generatingDemo && setShowDemoModal(false)}
        title="Xác nhận tạo khảo sát & kết quả mẫu"
        maxWidth="max-w-lg"
      >
        <div className="space-y-4 text-xs text-slate-700">
          <p className="leading-relaxed">
            Hệ thống sẽ kiểm tra danh sách sinh viên đang học hiện có trong cơ sở dữ liệu và thực hiện các thao tác an toàn sau (không xóa hay ghi đè phản hồi đã nộp):
          </p>
          <ul className="list-disc pl-5 space-y-1.5 leading-relaxed">
            <li>Tạo mới <strong>4 phiếu khảo sát DLU</strong> (nếu chưa tồn tại): giảng dạy chuyên ngành CNTT, khảo sát ẩn danh bắt buộc 100%, thực tập K46–K47 và tổng kết Đoàn - Hội (đã đóng).</li>
            <li>Sinh ngẫu nhiên có trọng số các lượt nộp <strong>công khai và ẩn danh</strong> (không lưu IP cho lượt ẩn danh) cho 4 khảo sát mới và bổ sung cho 2 khảo sát mẫu có sẵn.</li>
            <li>Có thể bấm lại nhiều lần an toàn: hệ thống tự bỏ qua các khảo sát và sinh viên đã nộp bài.</li>
          </ul>
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowDemoModal(false)}
              disabled={generatingDemo}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 font-bold hover:bg-slate-50 transition cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleGenerateDemoData}
              disabled={generatingDemo}
              className="px-4 py-2 rounded-xl bg-dlu-primary hover:bg-dlu-hover text-white font-bold shadow-sm transition cursor-pointer disabled:opacity-50"
            >
              {generatingDemo ? 'Đang khởi tạo...' : 'Xác nhận tạo dữ liệu'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={!!selectedError}
        onClose={() => setSelectedError(null)}
        title={`Chi tiết lỗi (${selectedError?.source || ''})`}
        maxWidth="max-w-2xl"
      >
        {selectedError && (
          <div className="space-y-3 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
              <div><strong>Thời gian:</strong> {formatSurveyDateTime(selectedError.created_at)}</div>
              <div><strong>Nguồn:</strong> {selectedError.source}</div>
              <div><strong>Thông báo:</strong> {selectedError.message}</div>
            </div>
            <div>
              <div className="font-bold text-slate-700 mb-1">Chi tiết kỹ thuật:</div>
              <pre className="p-3 bg-slate-900 text-slate-100 rounded-xl text-[11px] overflow-x-auto whitespace-pre-wrap max-h-80">
                {selectedError.detail || 'Không có chi tiết bổ sung.'}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
