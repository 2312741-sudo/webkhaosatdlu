import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import DLULogo from '../../assets/DLULogo';
import ProfileModal from './ProfileModal';
import { 
  LogOut, 
  ClipboardList, 
  PlusCircle, 
  History, 
  Users, 
  ShieldCheck, 
  Menu, 
  X, 
  Mail, 
  Phone, 
  ExternalLink,
  User,
  Settings,
  LayoutDashboard,
  Home,
  Repeat,
  Eye,
  Activity
} from 'lucide-react';

export default function Navbar() {
  const { user, logout, switchRole, isAuthenticated } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [switchingRole, setSwitchingRole] = useState(false);

  const canSwitchRole = Boolean(isAuthenticated && user && (user.baseRole === 'ADMIN' || user.role === 'ADMIN'));

  const handleSwitchRole = async (targetRole) => {
    if (!canSwitchRole || switchingRole || user?.role === targetRole) return;
    setSwitchingRole(true);
    try {
      const updated = await switchRole(targetRole);
      const roleLabels = {
        ADMIN: 'Quản trị viên (Admin)',
        STAFF: 'Cán bộ khảo sát',
        STUDENT: 'Sinh viên'
      };
      success(`Đã chuyển sang vai trò ${roleLabels[updated.role] || updated.role}`);
      setIsMobileMenuOpen(false);
      navigate(updated.role === 'STUDENT' ? '/student/surveys' : '/staff/surveys');
    } catch (err) {
      toastError(err.response?.data?.message || 'Không thể chuyển đổi vai trò.');
    } finally {
      setSwitchingRole(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleHeaderLoginClick = () => {
    if (location.pathname === '/login') {
      const submitBtn = document.getElementById('login-submit-btn');
      if (submitBtn) {
        submitBtn.click();
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else {
      navigate('/login');
    }
  };

  const isActive = (path) => {
    if (path === '/staff/surveys' && (location.pathname.startsWith('/staff/surveys') && location.pathname !== '/staff/surveys/create')) {
      return true;
    }
    return location.pathname === path;
  };

  return (
    <header className="shadow-md sticky top-0 z-40">
      {/* 1. Top Utility Header Bar - Màu tối (#0F5132 / #0B281F) */}
      <div className="bg-[#0B281F] text-slate-200 text-[11px] px-4 py-1.5 border-b border-dlu-primary/40">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-2 font-medium">
          <div className="flex items-center gap-4">
            <span className="font-bold text-dlu-accent uppercase tracking-wider">CỔNG THÔNG TIN KHẢO SÁT TRỰC TUYẾN DLU</span>
            <span className="hidden sm:inline text-white/30">|</span>
            <div className="hidden sm:flex items-center gap-1 text-slate-300">
              <Mail className="w-3 h-3 text-dlu-accent" />
              <span>it@dlu.edu.vn</span>
            </div>
            <div className="hidden md:flex items-center gap-1 text-slate-300">
              <Phone className="w-3 h-3 text-dlu-accent" />
              <span>(0263) 3822246</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="italic font-serif text-dlu-accent/90">"Thụ nhân – Khai phóng – Bản sắc"</span>
            <span className="text-white/30">|</span>
            <a 
              href="https://dlu.edu.vn" 
              target="_blank" 
              rel="noreferrer"
              className="text-dlu-accent hover:text-yellow-300 hover:underline flex items-center gap-0.5 font-bold transition"
            >
              <span>dlu.edu.vn</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>

      {/* 2. Main University Brand Header - Nền Trắng Sáng với Logo Thật DLU */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          {/* Brand Logo & Institution Titles */}
          <Link 
            to={isAuthenticated && user ? (user.role === 'STUDENT' ? '/student/surveys' : '/staff/surveys') : '/login'} 
            className="flex items-center gap-3 group"
          >
            <DLULogo className="w-11 h-11 sm:w-12 sm:h-12 group-hover:scale-105 transition-transform duration-300 flex-shrink-0" />
            <div>
              <div className="text-[10px] sm:text-[11px] font-bold text-dlu-red uppercase tracking-wider leading-tight">
                BỘ GIÁO DỤC VÀ ĐÀO TẠO
              </div>
              <div className="text-base sm:text-xl font-black text-dlu-primary tracking-tight leading-tight group-hover:text-dlu-dark transition">
                TRƯỜNG ĐẠI HỌC ĐÀ LẠT
              </div>
              <div className="text-xs sm:text-sm font-bold text-dlu-accent leading-tight">
                KHOA CÔNG NGHỆ THÔNG TIN
              </div>
            </div>
          </Link>

          {/* User Profile on Right */}
          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsProfileModalOpen(true)}
                title={user.role === 'STUDENT' ? 'Xem hồ sơ sinh viên' : 'Thông tin tài khoản'}
                className="hidden sm:flex items-center gap-2.5 p-1.5 px-3 rounded-2xl hover:bg-slate-100 transition text-right group border border-transparent hover:border-slate-200"
              >
                <div className="flex flex-col text-right">
                  <div className="text-sm font-extrabold text-slate-900 leading-tight group-hover:text-dlu-primary transition flex items-center justify-end gap-1">
                    <span>{user.fullName}</span>
                    {user.role === 'STUDENT' ? (
                      <User className="w-3.5 h-3.5 text-slate-400 group-hover:text-dlu-primary" />
                    ) : (
                      <Settings className="w-3.5 h-3.5 text-slate-400 group-hover:text-dlu-primary" />
                    )}
                  </div>
                  <div className="text-xs text-dlu-primary font-bold">
                    {user.role === 'ADMIN' && 'Quản trị viên'}
                    {user.role === 'STAFF' && 'Cán bộ khảo sát'}
                    {user.role === 'STUDENT' && `Sinh viên ${user.studentCode || ''}${user.className ? ` (Lớp ${user.className})` : ''}`}
                  </div>
                </div>
              </button>

              <button
                onClick={handleLogout}
                title="Đăng xuất"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-dlu-red border border-rose-200 text-xs font-bold transition shadow-sm"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Đăng xuất</span>
              </button>

              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
              >
                {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleHeaderLoginClick}
              className="px-5 py-2.5 rounded-xl bg-dlu-primary hover:bg-dlu-hover text-white font-bold text-xs transition shadow border border-dlu-dark cursor-pointer active:scale-95"
            >
              Đăng nhập
            </button>
          )}
        </div>
      </div>

      {/* 3. Deep Moss Green Navigation Bar (#1B4D3E) with Ochre Gold Border (#C9A227) */}
      <div className="bg-dlu-primary text-white border-b-2 border-dlu-accent px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between h-11">
          <nav className="hidden md:flex items-center gap-1 text-xs font-bold">
            {isAuthenticated ? (
              <>
                {user.role === 'STUDENT' && (
                  <>
                    <Link
                      to="/student/surveys"
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition ${
                        isActive('/student/surveys')
                          ? 'bg-dlu-dark text-dlu-accent shadow font-black border border-dlu-accent/40'
                          : 'text-slate-100 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Home className="w-4 h-4 text-dlu-accent" />
                      Trang chủ
                    </Link>

                    <Link
                      to="/student/surveys"
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition text-slate-100 hover:bg-white/10 hover:text-white"
                    >
                      <ClipboardList className="w-4 h-4 text-dlu-accent" />
                      Khảo sát của tôi
                    </Link>
                  </>
                )}

                {(user.role === 'STAFF' || user.role === 'ADMIN') && (
                  <>
                    <Link
                      to="/staff/surveys"
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition ${
                        isActive('/staff/surveys')
                          ? 'bg-dlu-dark text-dlu-accent shadow font-black border border-dlu-accent/40'
                          : 'text-slate-100 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Home className="w-4 h-4 text-dlu-accent" />
                      Trang chủ
                    </Link>

                    <Link
                      to="/staff/surveys/create"
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition ${
                        isActive('/staff/surveys/create')
                          ? 'bg-dlu-dark text-dlu-accent shadow font-black border border-dlu-accent/40'
                          : 'text-slate-100 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <PlusCircle className="w-4 h-4 text-dlu-accent" />
                      Tạo khảo sát
                    </Link>

                    <Link
                      to="/analytics/history"
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition ${
                        isActive('/analytics/history')
                          ? 'bg-dlu-dark text-dlu-accent shadow font-black border border-dlu-accent/40'
                          : 'text-slate-100 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <History className="w-4 h-4 text-dlu-accent" />
                      Lịch sử & Báo cáo
                    </Link>
                  </>
                )}

                {user.role === 'ADMIN' && (
                  <>
                    <Link
                      to="/admin/students"
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition ${
                        isActive('/admin/students')
                          ? 'bg-dlu-dark text-dlu-accent shadow font-black border border-dlu-accent/40'
                          : 'text-slate-100 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <ClipboardList className="w-4 h-4 text-dlu-accent" />
                      Danh sách sinh viên
                    </Link>
                    <Link
                      to="/admin/users"
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition ${
                        isActive('/admin/users')
                          ? 'bg-dlu-dark text-dlu-accent shadow font-black border border-dlu-accent/40'
                          : 'text-slate-100 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Users className="w-4 h-4 text-dlu-accent" />
                      Quản lý Người dùng
                    </Link>
                    <Link
                      to="/admin/audit-logs"
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition ${
                        isActive('/admin/audit-logs')
                          ? 'bg-dlu-dark text-dlu-accent shadow font-black border border-dlu-accent/40'
                          : 'text-slate-100 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4 text-dlu-accent" />
                      Nhật ký Hệ thống
                    </Link>
                    <Link
                      to="/admin/system"
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition ${
                        isActive('/admin/system')
                          ? 'bg-dlu-dark text-dlu-accent shadow font-black border border-dlu-accent/40'
                          : 'text-slate-100 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Activity className="w-4 h-4 text-dlu-accent" />
                      Tình trạng hệ thống
                    </Link>
                  </>
                )}
              </>
            ) : (
              <span className="text-slate-200 py-1 font-medium">Hệ thống khảo sát trực tuyến chất lượng đào tạo DLU</span>
            )}
          </nav>

          <div className="flex items-center gap-3">
            {canSwitchRole ? (
              <div className="hidden md:flex items-center gap-1.5 bg-dlu-dark/80 border border-dlu-accent/40 rounded-xl p-1">
                <span className="text-[10px] font-bold text-dlu-accent px-1.5 flex items-center gap-1">
                  <Repeat className="w-3 h-3" />
                  <span>Vai trò:</span>
                </span>
                {[
                  { id: 'ADMIN', label: 'Admin' },
                  { id: 'STAFF', label: 'Cán bộ' },
                  { id: 'STUDENT', label: 'Sinh viên' }
                ].map((item) => {
                  const active = user.role === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={switchingRole}
                      onClick={() => handleSwitchRole(item.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                        active
                          ? 'bg-dlu-accent text-dlu-dark shadow-sm'
                          : 'text-slate-200 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="text-[11px] text-dlu-accent font-bold hidden md:block">
                Khoa CNTT – Trường Đại học Đà Lạt
              </div>
            )}
          </div>
        </div>

        {/* Mobile Menu */}
        {isAuthenticated && isMobileMenuOpen && (
          <div className="md:hidden py-3 border-t border-white/10 flex flex-col gap-1 pb-3 text-xs">
            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                setIsProfileModalOpen(true);
              }}
              className="text-left px-3 py-2 bg-dlu-dark rounded-lg text-white font-bold mb-1 border border-dlu-accent/30"
            >
              <div>{user.fullName}</div>
              <div className="text-[10px] text-dlu-accent">
                {user.role === 'STUDENT' ? 'Xem hồ sơ sinh viên' : 'Thông tin tài khoản'}
              </div>
            </button>

            {canSwitchRole && (
              <div className="px-3 py-2 mb-1 bg-dlu-dark/70 rounded-lg border border-dlu-accent/30">
                <div className="text-[10px] font-bold text-dlu-accent uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <Repeat className="w-3 h-3" />
                  <span>Chế độ xem vai trò</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'ADMIN', label: 'Admin' },
                    { id: 'STAFF', label: 'Cán bộ' },
                    { id: 'STUDENT', label: 'Sinh viên' }
                  ].map((item) => {
                    const active = user.role === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={switchingRole}
                        onClick={() => handleSwitchRole(item.id)}
                        className={`py-1.5 rounded-lg text-[11px] font-bold transition ${
                          active
                            ? 'bg-dlu-accent text-dlu-dark shadow'
                            : 'bg-white/10 text-white hover:bg-white/20'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {user.role === 'STUDENT' && (
              <>
                <Link
                  to="/student/surveys"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-white hover:bg-white/10"
                >
                  <Home className="w-4 h-4 text-dlu-accent" />
                  Trang chủ
                </Link>
                <Link
                  to="/student/surveys"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-white hover:bg-white/10"
                >
                  <ClipboardList className="w-4 h-4 text-dlu-accent" />
                  Khảo sát của tôi
                </Link>
              </>
            )}

            {(user.role === 'STAFF' || user.role === 'ADMIN') && (
              <>
                <Link
                  to="/staff/surveys"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-white hover:bg-white/10"
                >
                  <Home className="w-4 h-4 text-dlu-accent" />
                  Trang chủ
                </Link>
                <Link
                  to="/staff/surveys/create"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-white hover:bg-white/10"
                >
                  <PlusCircle className="w-4 h-4 text-dlu-accent" />
                  Tạo khảo sát
                </Link>
                <Link
                  to="/analytics/history"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-white hover:bg-white/10"
                >
                  <History className="w-4 h-4 text-dlu-accent" />
                  Lịch sử & Báo cáo
                </Link>
              </>
            )}

            {user.role === 'ADMIN' && (
              <>
                <Link
                  to="/admin/students"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-white hover:bg-white/10"
                >
                  <ClipboardList className="w-4 h-4 text-dlu-accent" />
                  Danh sách sinh viên
                </Link>
                <Link
                  to="/admin/users"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-white hover:bg-white/10"
                >
                  <Users className="w-4 h-4 text-dlu-accent" />
                  Quản lý Người dùng
                </Link>
                <Link
                  to="/admin/audit-logs"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-white hover:bg-white/10"
                >
                  <ShieldCheck className="w-4 h-4 text-dlu-accent" />
                  Nhật ký Hệ thống
                </Link>
                <Link
                  to="/admin/system"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-white hover:bg-white/10"
                >
                  <Activity className="w-4 h-4 text-dlu-accent" />
                  Tình trạng hệ thống
                </Link>
              </>
            )}
          </div>
        )}
      </div>

      {/* Banner thông báo khi Admin đang xem thử bằng vai trò khác */}
      {canSwitchRole && user?.isRoleSwitched && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 lg:px-8 py-1.5">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-amber-900 font-semibold">
              <Eye className="w-4 h-4 text-amber-700 flex-shrink-0" />
              <span>
                Đang xem thử hệ thống với vai trò{' '}
                <strong className="font-extrabold">
                  {user.role === 'STUDENT' ? 'Sinh viên' : 'Cán bộ khảo sát'}
                </strong>
              </span>
            </div>
            <button
              type="button"
              disabled={switchingRole}
              onClick={() => handleSwitchRole('ADMIN')}
              className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] transition shadow-sm cursor-pointer"
            >
              Quay lại quyền Admin
            </button>
          </div>
        </div>
      )}

      {/* Student Profile Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />
    </header>
  );
}
