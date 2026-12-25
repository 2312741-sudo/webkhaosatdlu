import React, { useState, useEffect, useRef } from 'react';
import api from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import Modal from '../../components/common/Modal';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { formatSurveyDateTime } from '../../utils/dateTime';
import {
  Search,
  Download,
  Upload,
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';

const STATUS_META = {
  STUDYING: { label: 'Đang học', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  DEFERRED: { label: 'Bảo lưu', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  DROPPED: { label: 'Thôi học', className: 'bg-rose-50 text-rose-700 border-rose-200' }
};

const ACTION_META = {
  CREATE: { label: 'Thêm mới', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  UPDATE: { label: 'Cập nhật', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  UNCHANGED: { label: 'Không đổi', className: 'bg-slate-100 text-slate-600 border-slate-200' },
  ERROR: { label: 'Lỗi', className: 'bg-rose-100 text-rose-700 border-rose-200' }
};

export default function StudentRosterPage() {
  const { success, error: toastError } = useToast();
  const fileInputRef = useRef(null);

  const [students, setStudents] = useState([]);
  const [faculties, setFaculties] = useState([]);
  const [classOptions, setClassOptions] = useState([]);
  const [yearOptions, setYearOptions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    q: '',
    class_name: '',
    academic_year: '',
    faculty_id: '',
    enrollment_status: ''
  });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });

  // Import Excel Modal
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewResult, setPreviewResult] = useState(null);
  const [onlyShowErrors, setOnlyShowErrors] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [commitSummary, setCommitSummary] = useState(null);

  // Edit Student Modal
  const [editingStudent, setEditingStudent] = useState(null);
  const [editForm, setEditForm] = useState({
    student_code: '',
    full_name: '',
    email: '',
    class_name: '',
    academic_year: '',
    faculty_id: '',
    enrollment_status: 'STUDYING'
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [sampleCount, setSampleCount] = useState(0);
  const [showDeleteSampleModal, setShowDeleteSampleModal] = useState(false);
  const [deletingSample, setDeletingSample] = useState(false);
  const [deletingStudent, setDeletingStudent] = useState(null);
  const [deletingOne, setDeletingOne] = useState(false);

  useEffect(() => {
    fetchFaculties();
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [page, filters.class_name, filters.academic_year, filters.faculty_id, filters.enrollment_status]);

  const fetchFaculties = async () => {
    try {
      const res = await api.get('/surveys/faculties');
      if (res.data?.success) {
        setFaculties(res.data.data || []);
      }
    } catch (_) {}
  };

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', String(page));
      params.append('limit', '20');
      if (filters.q.trim()) params.append('q', filters.q.trim());
      if (filters.class_name) params.append('class_name', filters.class_name);
      if (filters.academic_year) params.append('academic_year', filters.academic_year);
      if (filters.faculty_id) params.append('faculty_id', filters.faculty_id);
      if (filters.enrollment_status) params.append('enrollment_status', filters.enrollment_status);

      const res = await api.get(`/students?${params.toString()}`);
      if (res.data?.success) {
        const data = res.data.data;
        setStudents(data.items || []);
        setPagination(data.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 });
        setSampleCount(Number(data.sample_count || 0));
        setClassOptions(data.filters?.classes || []);
        setYearOptions(data.filters?.academicYears || []);
      }
    } catch (err) {
      toastError(err.response?.data?.message || 'Không thể tải danh sách sinh viên.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (page !== 1) {
      setPage(1);
    } else {
      fetchStudents();
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const res = await api.get('/students/import/template', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'mau_danh_sach_sinh_vien.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (_) {
      toastError('Không thể tải file mẫu.');
    }
  };

  const handleOpenImportModal = () => {
    setSelectedFile(null);
    setPreviewResult(null);
    setCommitSummary(null);
    setOnlyShowErrors(false);
    setIsImportModalOpen(true);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewResult(null);
    setCommitSummary(null);
    setPreviewLoading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/students/import/preview', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data?.success) {
        setPreviewResult(res.data.data);
      }
    } catch (err) {
      toastError(err.response?.data?.message || 'Không thể đọc file Excel. Hãy kiểm tra lại định dạng.');
    } finally {
      setPreviewLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCommitImport = async () => {
    if (!previewResult?.previewId) return;
    setCommitting(true);
    try {
      const res = await api.post('/students/import/commit', {
        previewId: previewResult.previewId
      });
      if (res.data?.success) {
        setCommitSummary(res.data.data);
        success(res.data.message || 'Đã nhập danh sách sinh viên.');
        fetchStudents();
      }
    } catch (err) {
      toastError(err.response?.data?.message || 'Không thể ghi danh sách sinh viên.');
    } finally {
      setCommitting(false);
    }
  };

  const handleOpenEditModal = (st) => {
    setEditingStudent(st);
    setEditForm({
      student_code: st.student_code || '',
      full_name: st.full_name || '',
      email: st.email || '',
      class_name: st.class_name || '',
      academic_year: st.academic_year || '',
      faculty_id: st.faculty_id || '',
      enrollment_status: st.enrollment_status || 'STUDYING'
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingStudent) return;
    setSavingEdit(true);
    try {
      const res = await api.put(`/users/${editingStudent.id}`, {
        ...editForm,
        role: 'STUDENT'
      });
      if (res.data?.success) {
        success('Đã lưu hồ sơ sinh viên.');
        setEditingStudent(null);
        fetchStudents();
      }
    } catch (err) {
      toastError(err.response?.data?.message || 'Không thể lưu hồ sơ sinh viên.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDeleteSample = async () => {
    setDeletingSample(true);
    try {
      const res = await api.delete('/students/sample');
      if (res.data?.success) {
        success(res.data.message || 'Đã xóa sinh viên mẫu.');
        setShowDeleteSampleModal(false);
        if (page !== 1) setPage(1);
        else fetchStudents();
      }
    } catch (err) {
      toastError(err.response?.data?.message || 'Không thể xóa sinh viên mẫu.');
    } finally {
      setDeletingSample(false);
    }
  };

  const handleConfirmDeleteOne = async () => {
    if (!deletingStudent) return;
    setDeletingOne(true);
    try {
      const res = await api.delete(`/students/${deletingStudent.id}`);
      if (res.data?.success) {
        success(res.data.message || 'Đã xóa sinh viên.');
        setDeletingStudent(null);
        fetchStudents();
      }
    } catch (err) {
      toastError(err.response?.data?.message || 'Không thể xóa sinh viên.');
    } finally {
      setDeletingOne(false);
    }
  };

  const previewRows = previewResult?.rows || [];
  const displayedPreviewRows = onlyShowErrors
    ? previewRows.filter((r) => r.errors.length > 0)
    : previewRows;
  const writeCount = previewResult ? (previewResult.summary.create + previewResult.summary.update) : 0;

  return (
    <DashboardLayout
      title="Danh sách sinh viên"
      subtitle="Chỉ sinh viên có trong danh sách mới đăng nhập và làm khảo sát được."
      actionButton={
        <div className="flex flex-wrap items-center gap-2.5">
          {sampleCount > 0 && (
            <button
              type="button"
              onClick={() => setShowDeleteSampleModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100 shadow-sm transition cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Xóa SV mẫu ({sampleCount})</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 shadow-sm transition cursor-pointer"
          >
            <Download className="w-4 h-4 text-dlu-primary" />
            <span>Tải file mẫu</span>
          </button>

          <button
            type="button"
            onClick={handleOpenImportModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-dlu-primary text-white text-xs font-bold hover:bg-dlu-hover shadow-md transition cursor-pointer"
          >
            <Upload className="w-4 h-4 text-dlu-accent" />
            <span>Nhập từ Excel</span>
          </button>
        </div>
      }
    >
      {/* Bộ lọc */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm mb-6 flex flex-col lg:flex-row items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="w-full lg:w-80 relative">
          <input
            type="text"
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            placeholder="Tìm theo MSSV, họ tên, email..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-dlu-primary transition"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        </form>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <select
            value={filters.class_name}
            onChange={(e) => {
              setPage(1);
              setFilters({ ...filters, class_name: e.target.value });
            }}
            className="bg-slate-50 border border-slate-200 rounded-xl text-xs py-2 px-3 font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-dlu-primary"
          >
            <option value="">Tất cả lớp</option>
            {classOptions.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={filters.academic_year}
            onChange={(e) => {
              setPage(1);
              setFilters({ ...filters, academic_year: e.target.value });
            }}
            className="bg-slate-50 border border-slate-200 rounded-xl text-xs py-2 px-3 font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-dlu-primary"
          >
            <option value="">Tất cả khóa</option>
            {yearOptions.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>

          <select
            value={filters.faculty_id}
            onChange={(e) => {
              setPage(1);
              setFilters({ ...filters, faculty_id: e.target.value });
            }}
            className="bg-slate-50 border border-slate-200 rounded-xl text-xs py-2 px-3 font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-dlu-primary"
          >
            <option value="">Tất cả khoa</option>
            {faculties.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>

          <select
            value={filters.enrollment_status}
            onChange={(e) => {
              setPage(1);
              setFilters({ ...filters, enrollment_status: e.target.value });
            }}
            className="bg-slate-50 border border-slate-200 rounded-xl text-xs py-2 px-3 font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-dlu-primary"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="STUDYING">Đang học</option>
            <option value="DEFERRED">Bảo lưu</option>
            <option value="DROPPED">Thôi học</option>
          </select>
        </div>
      </div>

      {/* Bảng danh sách */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-10 h-10 border-4 border-dlu-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-500 mt-3 font-semibold">Đang tải danh sách sinh viên...</p>
        </div>
      ) : students.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200">
          <h3 className="text-base font-bold text-slate-700">Chưa có sinh viên nào khớp bộ lọc</h3>
          <p className="text-xs text-slate-500 mt-1">Bấm "Nhập từ Excel" để tải danh sách sinh viên lên hệ thống.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <th className="py-3.5 px-4">MSSV</th>
                  <th className="py-3.5 px-4">Họ tên</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Lớp</th>
                  <th className="py-3.5 px-4">Khóa</th>
                  <th className="py-3.5 px-4">Khoa</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-4">Cập nhật lần cuối</th>
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((st) => {
                  const statusMeta = STATUS_META[st.enrollment_status] || STATUS_META.STUDYING;
                  const lastUpdated = st.imported_at || st.updated_at;
                  return (
                    <tr key={st.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4 font-bold text-dlu-primary">{st.student_code || '—'}</td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{st.full_name}</td>
                      <td className="py-3 px-4 text-slate-600">{st.email}</td>
                      <td className="py-3 px-4 text-slate-700 font-medium">{st.class_name || '—'}</td>
                      <td className="py-3 px-4 text-slate-700 font-medium">{st.academic_year || '—'}</td>
                      <td className="py-3 px-4 text-slate-600">{st.faculty_code || st.faculty_name || '—'}</td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusMeta.className}`}>
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {lastUpdated ? formatSurveyDateTime(lastUpdated) : '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(st)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition cursor-pointer"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span>Sửa</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingStudent(st)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Xóa</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <span>
                Tổng {pagination.total} sinh viên · Trang {pagination.page} / {pagination.totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Nhập từ Excel */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        title="Nhập danh sách sinh viên từ Excel"
        maxWidth="max-w-4xl"
      >
        <div className="space-y-4 text-xs">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="font-bold text-slate-800">Chọn file Excel (.xlsx, tối đa 5 MB)</div>
              <div className="text-slate-500 mt-0.5">
                {selectedFile ? `Đã chọn: ${selectedFile.name}` : 'Cột: MSSV, Họ tên, Email, Lớp, Khóa, Khoa, Trạng thái'}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={previewLoading}
                className="px-4 py-2 rounded-xl bg-dlu-primary hover:bg-dlu-hover text-white font-bold transition cursor-pointer disabled:opacity-50"
              >
                {previewLoading ? 'Đang đọc file...' : 'Chọn file .xlsx'}
              </button>
            </div>
          </div>

          {commitSummary && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2">
              <div className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Đã hoàn tất nhập danh sách sinh viên</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                <div className="bg-white p-2.5 rounded-lg border border-emerald-200">
                  <div className="text-slate-500">Thêm mới</div>
                  <div className="text-base font-black text-emerald-700">{commitSummary.created}</div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-emerald-200">
                  <div className="text-slate-500">Cập nhật</div>
                  <div className="text-base font-black text-blue-700">{commitSummary.updated}</div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-emerald-200">
                  <div className="text-slate-500">Không đổi</div>
                  <div className="text-base font-black text-slate-700">{commitSummary.unchanged}</div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-emerald-200">
                  <div className="text-slate-500">Dòng lỗi bỏ qua</div>
                  <div className="text-base font-black text-rose-700">{commitSummary.skipped_errors}</div>
                </div>
              </div>
            </div>
          )}

          {previewResult && !commitSummary && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex flex-wrap items-center gap-3 font-bold">
                  <span className="text-emerald-700">Thêm mới: {previewResult.summary.create}</span>
                  <span className="text-blue-700">Cập nhật: {previewResult.summary.update}</span>
                  <span className="text-slate-600">Không đổi: {previewResult.summary.unchanged}</span>
                  <span className="text-rose-700">Lỗi: {previewResult.summary.error}</span>
                </div>

                <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyShowErrors}
                    onChange={(e) => setOnlyShowErrors(e.target.checked)}
                    className="w-4 h-4 text-dlu-primary rounded"
                  />
                  <span>Chỉ xem dòng lỗi</span>
                </label>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-80 overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold sticky top-0">
                    <tr>
                      <th className="py-2 px-3">Dòng</th>
                      <th className="py-2 px-3">Loại</th>
                      <th className="py-2 px-3">MSSV</th>
                      <th className="py-2 px-3">Họ tên</th>
                      <th className="py-2 px-3">Email</th>
                      <th className="py-2 px-3">Lớp / Khóa</th>
                      <th className="py-2 px-3">Ghi chú / Lỗi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {displayedPreviewRows.map((row) => {
                      const hasError = row.errors.length > 0;
                      const badge = ACTION_META[row.action] || ACTION_META.ERROR;
                      return (
                        <tr key={row.rowNumber} className={hasError ? 'bg-rose-50/70' : 'hover:bg-slate-50'}>
                          <td className="py-2 px-3 font-bold text-slate-500">{row.rowNumber}</td>
                          <td className="py-2 px-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.className}`}>
                              {badge.label}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-bold text-slate-800">{row.data.student_code || '—'}</td>
                          <td className="py-2 px-3 text-slate-800">{row.data.full_name || '—'}</td>
                          <td className="py-2 px-3 text-slate-600">{row.data.email || '—'}</td>
                          <td className="py-2 px-3 text-slate-600">
                            {row.data.class_name || '—'} {row.data.academic_year ? `(${row.data.academic_year})` : ''}
                          </td>
                          <td className="py-2 px-3 space-y-1">
                            {row.errors.map((errMsg, idx) => (
                              <div key={idx} className="text-rose-700 font-semibold flex items-center gap-1">
                                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                                <span>{errMsg}</span>
                              </div>
                            ))}
                            {row.warnings.map((warnMsg, idx) => (
                              <div key={idx} className="text-amber-700">Cảnh báo: {warnMsg}</div>
                            ))}
                            {row.errors.length === 0 && row.warnings.length === 0 && (
                              <span className="text-slate-400">Hợp lệ</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  disabled={committing || previewResult.summary.valid === 0}
                  onClick={handleCommitImport}
                  className="px-5 py-2 rounded-xl bg-dlu-primary hover:bg-dlu-hover text-white font-bold shadow transition disabled:opacity-50 cursor-pointer"
                >
                  {committing ? 'Đang ghi dữ liệu...' : `Ghi ${writeCount} dòng hợp lệ`}
                </button>
              </div>
            </>
          )}
        </div>
      </Modal>

      {/* Modal Sửa hồ sơ sinh viên */}
      <Modal
        isOpen={!!editingStudent}
        onClose={() => setEditingStudent(null)}
        title="Sửa hồ sơ sinh viên"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">MSSV</label>
              <input
                type="text"
                required
                value={editForm.student_code}
                onChange={(e) => setEditForm({ ...editForm, student_code: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-dlu-primary"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Họ tên</label>
              <input
                type="text"
                required
                value={editForm.full_name}
                onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-dlu-primary"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Email (@dlu.edu.vn)</label>
            <input
              type="email"
              required
              value={editForm.email}
              onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-dlu-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Lớp</label>
              <input
                type="text"
                value={editForm.class_name}
                onChange={(e) => setEditForm({ ...editForm, class_name: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-dlu-primary"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Khóa</label>
              <input
                type="text"
                value={editForm.academic_year}
                onChange={(e) => setEditForm({ ...editForm, academic_year: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-dlu-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Khoa</label>
              <select
                value={editForm.faculty_id}
                onChange={(e) => setEditForm({ ...editForm, faculty_id: e.target.value ? Number(e.target.value) : '' })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-dlu-primary"
              >
                <option value="">Chưa chọn</option>
                {faculties.map((f) => (
                  <option key={f.id} value={f.id}>{f.name} ({f.code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Trạng thái học tập</label>
              <select
                value={editForm.enrollment_status}
                onChange={(e) => setEditForm({ ...editForm, enrollment_status: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-dlu-primary font-semibold"
              >
                <option value="STUDYING">Đang học</option>
                <option value="DEFERRED">Bảo lưu</option>
                <option value="DROPPED">Thôi học</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingStudent(null)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="px-5 py-2 rounded-xl bg-dlu-primary hover:bg-dlu-hover text-white font-bold shadow disabled:opacity-50 cursor-pointer"
            >
              {savingEdit ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Xác nhận xóa SV mẫu */}
      <Modal
        isOpen={showDeleteSampleModal}
        onClose={() => !deletingSample && setShowDeleteSampleModal(false)}
        title="Xác nhận xóa danh sách sinh viên mẫu"
        maxWidth="max-w-md"
      >
        <div className="space-y-4 text-xs text-slate-700">
          <p className="leading-relaxed">
            Hệ thống sẽ xóa <strong>{sampleCount} sinh viên mẫu</strong> (các mã MSSV demo mặc định như <span className="font-mono">2111234</span>, <span className="font-mono">2211236</span>, <span className="font-mono">2311238</span>...) cùng các lượt phản hồi của riêng họ.
          </p>
          <p className="text-[11px] text-slate-500">
            Toàn bộ sinh viên thật bạn đã nhập từ Excel, tài khoản Quản trị viên và Cán bộ đều được giữ nguyên.
          </p>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowDeleteSampleModal(false)}
              disabled={deletingSample}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirmDeleteSample}
              disabled={deletingSample}
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow disabled:opacity-50 cursor-pointer"
            >
              {deletingSample ? 'Đang xóa...' : 'Xác nhận xóa'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal Xác nhận xóa 1 sinh viên */}
      <Modal
        isOpen={!!deletingStudent}
        onClose={() => !deletingOne && setDeletingStudent(null)}
        title="Xác nhận xóa sinh viên"
        maxWidth="max-w-md"
      >
        {deletingStudent && (
          <div className="space-y-4 text-xs text-slate-700">
            <p className="leading-relaxed">
              Bạn có chắc chắn muốn xóa sinh viên <strong>{deletingStudent.student_code} - {deletingStudent.full_name}</strong> ({deletingStudent.email}) cùng các lượt phản hồi của sinh viên này?
            </p>
            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingStudent(null)}
                disabled={deletingOne}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteOne}
                disabled={deletingOne}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow disabled:opacity-50 cursor-pointer"
              >
                {deletingOne ? 'Đang xóa...' : 'Xác nhận xóa'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
