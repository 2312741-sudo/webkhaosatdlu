import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import Modal from '../../components/common/Modal';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { formatSurveyDateTime } from '../../utils/dateTime';
import { Activity, Bell, Play, RefreshCw } from 'lucide-react';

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
        if (res.data.data?.has_target) {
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
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-bold text-slate-900">
                50 lỗi hệ thống gần nhất ({statusData.system_errors?.length || 0})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Bấm vào một dòng để xem chi tiết kỹ thuật.</p>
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
        </div>
      ) : null}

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
