import React, { useState, useEffect } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import LikertBarChart from '../../components/charts/LikertBarChart';
import OptionPieChart from '../../components/charts/OptionPieChart';
import Badge from '../../components/common/Badge';
import { 
  ArrowLeft, 
  FileSpreadsheet, 
  FileText, 
  Users, 
  Clock, 
  Star, 
  Filter, 
  TrendingUp,
  UserCheck,
  EyeOff,
  Lock,
  ShieldCheck
} from 'lucide-react';

function formatScoreVi(value) {
  const num = Number(value || 0);
  return num.toFixed(2).replace('.', ',');
}

export default function SurveyAnalyticsPage() {
  const { surveyId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { success, error: toastError } = useToast();

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(() => ({
    identity: searchParams.get('identity') || 'ALL',
    class_name: searchParams.get('class_name') || '',
    academic_year: searchParams.get('academic_year') || '',
    date_from: searchParams.get('date_from') || '',
    date_to: searchParams.get('date_to') || ''
  }));
  const [exporting, setExporting] = useState(false);

  const buildFilterQueryString = (f) => {
    const params = new URLSearchParams();
    if (f.identity && f.identity !== 'ALL') params.append('identity', f.identity);
    if (f.class_name) params.append('class_name', f.class_name);
    if (f.academic_year) params.append('academic_year', f.academic_year);
    if (f.date_from) params.append('date_from', f.date_from);
    if (f.date_to) params.append('date_to', f.date_to);
    return params.toString();
  };

  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (filters.identity && filters.identity !== 'ALL') nextParams.set('identity', filters.identity);
    if (filters.class_name) nextParams.set('class_name', filters.class_name);
    if (filters.academic_year) nextParams.set('academic_year', filters.academic_year);
    if (filters.date_from) nextParams.set('date_from', filters.date_from);
    if (filters.date_to) nextParams.set('date_to', filters.date_to);
    setSearchParams(nextParams, { replace: true });

    fetchAnalytics();
  }, [surveyId, filters]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const qs = buildFilterQueryString(filters);
      const url = `/analytics/${surveyId}${qs ? `?${qs}` : ''}`;

      const res = await api.get(url);
      if (res.data.success) {
        setAnalytics(res.data.data);
      }
    } catch (error) {
      toastError('Không thể tải dữ liệu thống kê khảo sát.');
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const qs = buildFilterQueryString(filters);
      const response = await api.get(`/reports/${surveyId}/excel${qs ? `?${qs}` : ''}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Bao_cao_khao_sat_${surveyId}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      success('Đã xuất báo cáo Excel.');
    } catch (error) {
      toastError('Không thể xuất báo cáo Excel.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      const qs = buildFilterQueryString(filters);
      const response = await api.get(`/reports/${surveyId}/pdf${qs ? `?${qs}` : ''}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Bao_cao_khao_sat_${surveyId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      success('Đã xuất báo cáo PDF.');
    } catch (error) {
      toastError('Không thể xuất báo cáo PDF.');
    } finally {
      setExporting(false);
    }
  };

  if (loading && !analytics) {
    return (
      <div className="py-24 text-center">
        <div className="w-10 h-10 border-4 border-dlu-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-xs text-slate-500 mt-3 font-semibold">Đang tổng hợp dữ liệu thống kê...</p>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="max-w-xl mx-auto my-16 p-8 bg-white rounded-3xl text-center border">
        <h3 className="text-base font-bold text-slate-800">Không tìm thấy dữ liệu</h3>
      </div>
    );
  }

  const {
    survey,
    summary,
    identity_breakdown: identityBreakdown = {
      all: { count: summary.total_responses || 0, avg_score: summary.overall_satisfaction_score || 0 },
      public: { count: summary.public_responses || 0, avg_score: 0 },
      anonymous: { count: summary.anonymous_responses || 0, avg_score: 0 }
    },
    category_breakdown,
    questions,
    available_classes,
    respondents = []
  } = analytics;

  const publicCount =
    summary.public_responses !== undefined
      ? summary.public_responses
      : respondents.filter((r) => !r.is_anonymous).length;
  const anonymousCount =
    summary.anonymous_responses !== undefined
      ? summary.anonymous_responses
      : respondents.filter((r) => r.is_anonymous).length;

  const formatBreakdownGroup = (group) => {
    const score = formatScoreVi(group?.avg_score || 0);
    return (group?.count || 0) < 3 ? `${score} (ít phản hồi)` : score;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Back button */}
      <Link
        to="/staff/surveys"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-dlu-primary transition mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Quay lại danh sách</span>
      </Link>

      {/* Top Banner with Title & Export Actions */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-md mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-dlu-primary via-emerald-600 to-dlu-accent"></div>

        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Badge status={survey.status} />
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
              {survey.faculty_name || 'Toàn trường DLU'}
            </span>
            <span className="text-xs text-slate-400">
              Người tạo: <strong>{survey.creator_name}</strong>
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
            Thống kê & Trực quan hóa: {survey.title}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Tổng hợp kết quả phản hồi của sinh viên theo các dạng biểu đồ và bộ lọc linh hoạt.
          </p>
        </div>

        {/* Export Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportExcel}
            disabled={exporting}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow transition disabled:opacity-50 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-300" />
            <span>Xuất Excel (.xlsx)</span>
          </button>

          <button
            onClick={handleExportPdf}
            disabled={exporting}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold shadow transition disabled:opacity-50 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-rose-300" />
            <span>Xuất PDF</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Card 1: Total Responses */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-dlu-primary flex items-center justify-center flex-shrink-0">
            <Users className="w-7 h-7" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tổng lượt phản hồi</div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-0.5 tabular-nums">
              {summary.total_responses} <span className="text-sm font-semibold text-slate-400">sinh viên</span>
            </div>
          </div>
        </div>

        {/* Card 2: Identity Breakdown (Công khai vs Ẩn danh) */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div className="flex-1">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Chế độ Danh tính</div>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-extrabold">
                <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Công khai: {publicCount}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-900 text-amber-300 text-xs font-extrabold">
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>Ẩn danh: {anonymousCount}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Overall Satisfaction Score */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
            <Star className="w-7 h-7 fill-amber-400" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Điểm hài lòng trung bình</div>
            <div className="text-2xl sm:text-3xl font-black text-dlu-primary mt-0.5 flex items-baseline gap-1 tabular-nums">
              {formatScoreVi(summary.overall_satisfaction_score)} <span className="text-sm font-semibold text-slate-400">/ 5,0</span>
            </div>
          </div>
        </div>

        {/* Card 4: Avg Time */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center flex-shrink-0">
            <Clock className="w-7 h-7" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Thời gian làm bài TB</div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-0.5 tabular-nums">
              {String(summary.avg_completion_time_minutes || 0).replace('.', ',')} <span className="text-sm font-semibold text-slate-400">phút</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Toolbar (kèm lọc Công khai / Ẩn danh & dòng so sánh) */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-sm mb-8 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL', label: `Tất cả (${identityBreakdown.all?.count ?? 0})` },
              { id: 'PUBLIC', label: `Công khai (${identityBreakdown.public?.count ?? 0})` },
              { id: 'ANONYMOUS', label: `Ẩn danh (${identityBreakdown.anonymous?.count ?? 0})` }
            ].map((tab) => {
              const active = filters.identity === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, identity: tab.id }))}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-dlu-primary text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="text-xs text-slate-600 font-medium tabular-nums">
            Điểm trung bình — tất cả: <strong>{formatBreakdownGroup(identityBreakdown.all)}</strong>
            {' · '}công khai: <strong>{formatBreakdownGroup(identityBreakdown.public)}</strong>
            {' · '}ẩn danh: <strong>{formatBreakdownGroup(identityBreakdown.anonymous)}</strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <Filter className="w-4 h-4 text-dlu-primary" />
            <span>Bộ lọc thống kê:</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Class Filter */}
            <select
              value={filters.class_name}
              onChange={(e) => setFilters({ ...filters, class_name: e.target.value })}
              className="bg-slate-50 border border-slate-200 rounded-xl text-xs py-2 px-3 focus:outline-none focus:ring-2 focus:ring-dlu-primary font-medium"
            >
              <option value="">Tất cả các Lớp</option>
              {available_classes?.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            {/* Academic Year */}
            <input
              type="text"
              placeholder="Khóa (vd: K45)"
              value={filters.academic_year}
              onChange={(e) => setFilters({ ...filters, academic_year: e.target.value })}
              className="bg-slate-50 border border-slate-200 rounded-xl text-xs py-2 px-3 w-32 focus:outline-none focus:ring-2 focus:ring-dlu-primary font-medium"
            />

            {(filters.identity !== 'ALL' || filters.class_name || filters.academic_year || filters.date_from || filters.date_to) && (
              <button
                onClick={() => setFilters({ identity: 'ALL', class_name: '', academic_year: '', date_from: '', date_to: '' })}
                className="text-xs font-bold text-rose-600 hover:underline px-2 cursor-pointer"
              >
                Đặt lại bộ lọc
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Category Breakdown Progress */}
      {category_breakdown && category_breakdown.length > 0 && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-100 shadow-sm mb-8">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-dlu-primary" />
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Điểm Đánh giá theo Nhóm Tiêu chí
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {category_breakdown.map((cat, idx) => {
              const score = cat.average_score;
              const pct = (score / 5) * 100;
              return (
                <div key={idx} className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="flex justify-between items-center text-xs font-bold text-slate-700 mb-1.5">
                    <span>{cat.category}</span>
                    <span className="text-dlu-primary font-black text-sm tabular-nums">{formatScoreVi(score)} / 5,0</span>
                  </div>
                  <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-dlu-primary to-dlu-accent h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Questions Analytics Charts */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
            Biểu đồ Thống kê Chi tiết từng Câu hỏi ({questions.length})
          </h2>
        </div>

        {questions.map((q, idx) => (
          <div
            key={q.id}
            className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-100 shadow-sm"
          >
            <div className="flex items-start gap-3 mb-4">
              <span className="w-7 h-7 rounded-xl bg-dlu-light text-dlu-primary font-bold text-xs flex items-center justify-center flex-shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 text-dlu-primary border border-emerald-100">
                    {q.question_type === 'LIKERT_5' && 'Thang đo Likert 1-5'}
                    {q.question_type === 'SINGLE_CHOICE' && 'Trắc nghiệm 1 lựa chọn'}
                    {q.question_type === 'MULTIPLE_CHOICE' && 'Trắc nghiệm nhiều lựa chọn'}
                    {q.question_type === 'TEXT' && 'Ý kiến tự luận'}
                  </span>
                  {q.category && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {q.category}
                    </span>
                  )}
                  <span className="text-[10px] text-slate-400">
                    {q.total_answers} lượt trả lời
                  </span>
                </div>

                <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                  {q.question_text}
                </h3>
              </div>
            </div>

            {/* Render appropriate chart according to Question Type */}
            <div className="pt-2">
              {q.question_type === 'LIKERT_5' && (
                <LikertBarChart stats={q.stats} questionText={q.question_text} />
              )}

              {['SINGLE_CHOICE', 'MULTIPLE_CHOICE'].includes(q.question_type) && q.stats && (
                <OptionPieChart options={q.stats.options} />
              )}

              {q.question_type === 'TEXT' && q.stats && (
                <div className="mt-2 space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {q.stats.text_responses && q.stats.text_responses.length > 0 ? (
                    q.stats.text_responses.map((ans, aIdx) => {
                      const isAnon = Boolean(ans.is_anonymous) || (!ans.full_name && !ans.student_code);
                      return (
                        <div key={aIdx} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 text-xs">
                          <div className="text-slate-800 font-medium leading-relaxed mb-2">
                            "{ans.text_answer}"
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1.5 border-t border-slate-200/60">
                            <div className="flex flex-wrap items-center gap-2">
                              {isAnon ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-800 text-amber-300 font-bold text-[10px]">
                                  <Lock className="w-3 h-3" />
                                  <span>Sinh viên Ẩn danh</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[10px]">
                                  <UserCheck className="w-3 h-3 text-emerald-600" />
                                  <span>
                                    {ans.full_name || 'Sinh viên'}
                                    {ans.student_code ? ` - ${ans.student_code}` : ''}
                                    {ans.class_name ? ` - ${ans.class_name}` : ''}
                                  </span>
                                </span>
                              )}
                            </div>
                            {ans.submitted_at && (
                              <span className="text-[10px] text-slate-400">
                                Gửi lúc: {new Date(ans.submitted_at).toLocaleString('vi-VN')}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-xs text-slate-400 italic py-3">Chưa có câu trả lời tự luận nào.</div>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Respondents List & Identity Mode Table */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-100 shadow-sm mt-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Users className="w-5 h-5 text-dlu-primary" />
              <span>Danh sách Lượt phản hồi & Trạng thái Danh tính ({respondents.length})</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Các lượt phản hồi ở chế độ Ẩn danh được hệ thống tự động che giấu thông tin cá nhân để bảo vệ quyền riêng tư của sinh viên.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
              Công khai: {publicCount}
            </span>
            <span className="px-3 py-1 rounded-full bg-slate-900 text-amber-300">
              Ẩn danh: {anonymousCount}
            </span>
          </div>
        </div>

        {respondents.length > 0 ? (
          <div className="border border-slate-200 rounded-2xl overflow-hidden overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                <tr>
                  <th className="py-3 px-4 w-14 text-center">STT</th>
                  <th className="py-3 px-4">Chế độ danh tính</th>
                  <th className="py-3 px-4">Mã SV</th>
                  <th className="py-3 px-4">Họ và tên</th>
                  <th className="py-3 px-4">Lớp / Khóa</th>
                  <th className="py-3 px-4 text-center">Thời gian làm bài</th>
                  <th className="py-3 px-4">Thời điểm nộp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {respondents.map((r, index) => {
                  const isAnon = Boolean(r.is_anonymous);
                  return (
                    <tr key={r.response_id || r.id || index} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 text-center font-bold text-slate-400">
                        {index + 1}
                      </td>
                      <td className="py-3 px-4">
                        {isAnon ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900 text-amber-300 font-bold text-[11px]">
                            <EyeOff className="w-3 h-3 text-amber-400" />
                            <span>Ẩn danh</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px]">
                            <UserCheck className="w-3 h-3 text-emerald-600" />
                            <span>Công khai</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-dlu-primary">
                        {isAnon ? (
                          <span className="text-slate-400 italic font-sans font-normal">Đã ẩn</span>
                        ) : (
                          r.student_code || '—'
                        )}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800">
                        {isAnon ? (
                          <span className="text-slate-400 italic font-normal">Sinh viên ẩn danh</span>
                        ) : (
                          r.full_name || '—'
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {isAnon ? (
                          <span className="text-slate-400 italic">—</span>
                        ) : (
                          <>
                            {r.class_name || '—'}
                            {r.academic_year ? ` (${r.academic_year})` : ''}
                          </>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center text-slate-600 font-medium">
                        {r.completion_time_seconds ? `${r.completion_time_seconds}s` : '—'}
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {r.submitted_at ? new Date(r.submitted_at).toLocaleString('vi-VN') : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 rounded-2xl bg-slate-50 border border-slate-100 text-center text-xs text-slate-400 italic">
            Chưa có lượt phản hồi nào phù hợp với bộ lọc hiện tại.
          </div>
        )}
      </div>
    </div>
  );
}
