import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import HeroBanner from '../../components/common/HeroBanner';
import { 
  CheckCircle2, 
  ExternalLink,
  ShieldCheck,
  Building2,
  UserCheck,
  Lock
} from 'lucide-react';

export default function LoginPage() {
  const { user, isAuthenticated } = useAuth();
  const { error: toastError } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || null;

  const handleRedirectAfterLogin = (loggedInUser) => {
    if (from) {
      navigate(from, { replace: true });
    } else if (loggedInUser.role === 'STUDENT') {
      navigate('/student/surveys', { replace: true });
    } else {
      navigate('/staff/surveys', { replace: true });
    }
  };

  useEffect(() => {
    if (isAuthenticated && user) {
      handleRedirectAfterLogin(user);
    }
  }, [isAuthenticated, user]);

  /**
   * Chuyển hướng sang Google OAuth2 với tên miền @dlu.edu.vn
   */
  const handleRedirectToGoogleOAuth = () => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    
    if (!clientId || clientId.includes('dlu-survey-oauth-client') || clientId.includes('placeholder')) {
      toastError('Chưa cấu hình VITE_GOOGLE_CLIENT_ID cho Google OAuth 2.0.');
      return;
    }

    const redirectUri = encodeURIComponent(`${window.location.origin}/auth/google/callback`);
    const scope = encodeURIComponent('openid email profile');
    const hd = 'dlu.edu.vn';
    const responseType = 'id_token token';
    const nonce = Math.random().toString(36).substring(2);

    const googleOAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=${encodeURIComponent(responseType)}&scope=${scope}&hd=${hd}&prompt=select_account&nonce=${nonce}`;

    window.location.href = googleOAuthUrl;
  };

  return (
    <div className="bg-dlu-bg">
      {/* 1. Official DLU Hero Banner */}
      <HeroBanner 
        title="HỆ THỐNG KHẢO SÁT MỨC ĐỘ HÀI LÒNG CỦA SINH VIÊN"
        subtitle="Cổng thông tin tiếp nhận ý kiến phản hồi về chất lượng đào tạo, cơ sở vật chất và dịch vụ hỗ trợ của Trường Đại học Đà Lạt."
      />

      {/* 2. Login Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Cột trái: Giới thiệu mục đích khảo sát & Triết lý DLU */}
          <div className="lg:col-span-7 flex">
            <div className="bg-white p-7 sm:p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col justify-between w-full">
              <div>
                <div className="flex items-center gap-3 mb-4 text-dlu-primary font-bold text-lg">
                  <Building2 className="w-6 h-6 text-dlu-accent" />
                  <span>Mục đích của Hệ thống Khảo sát DLU</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Nhằm nâng cao chất lượng giáo dục và đáp ứng tốt nhất nhu cầu học tập của sinh viên, Khoa Công nghệ Thông tin triển khai hệ thống khảo sát trực tuyến thường niên. Ý kiến phản hồi của các bạn sinh viên là căn cứ quan trọng để:
                </p>
                
                <ul className="mt-4 space-y-3 text-xs sm:text-sm text-slate-700 font-medium">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-dlu-primary flex-shrink-0 mt-0.5" />
                    <span>Cải tiến chương trình đào tạo, nội dung bài giảng và phương pháp giảng dạy.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-dlu-primary flex-shrink-0 mt-0.5" />
                    <span>Nâng cấp cấu hình phòng máy thực hành (A27, A28), đường truyền mạng và trang thiết bị.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-dlu-primary flex-shrink-0 mt-0.5" />
                    <span>Tăng cường hoạt động ngoại khóa, hội thảo kỹ năng thực chiến và kết nối doanh nghiệp IT.</span>
                  </li>
                </ul>
              </div>

              <div className="mt-6 p-4 bg-dlu-light/70 border border-dlu-primary/20 rounded-2xl flex items-center justify-between text-xs text-dlu-dark font-semibold">
                <span>Triết lý giáo dục:</span>
                <span className="text-dlu-primary font-serif font-bold italic text-sm">"Thụ nhân – Khai phóng – Bản sắc"</span>
              </div>
            </div>
          </div>

          {/* Cột phải: Thẻ Đăng nhập Google Workspace DLU duy nhất */}
          <div className="lg:col-span-5 flex">
            <div className="bg-white p-7 sm:p-8 rounded-3xl shadow-xl border border-slate-200 relative overflow-hidden flex flex-col justify-between w-full">
              <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-dlu-primary via-dlu-accent to-dlu-gold"></div>

              <div>
                <div className="text-center mb-6">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-dlu-light text-dlu-primary text-[11px] font-bold mb-2 border border-dlu-primary/20">
                    <ShieldCheck className="w-3.5 h-3.5 text-dlu-accent" />
                    <span>Cổng xác thực SSO chính thức</span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-black text-dlu-primary uppercase tracking-tight">
                    Đăng nhập Hệ thống
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Sử dụng tài khoản Google Workspace trường DLU (<span className="font-mono text-dlu-primary font-bold">@dlu.edu.vn</span>)
                  </p>
                </div>

                {/* Nút Đăng nhập Google DLU duy nhất */}
                <div className="mb-6">
                  <button
                    id="login-submit-btn"
                    type="button"
                    onClick={handleRedirectToGoogleOAuth}
                    className="w-full flex items-center justify-center gap-3.5 py-4 px-5 rounded-2xl border-2 border-dlu-primary/30 hover:border-dlu-primary bg-gradient-to-b from-white to-slate-50 hover:from-dlu-light/40 hover:to-white text-xs sm:text-sm font-bold text-slate-800 shadow-md hover:shadow-lg transition-all duration-200 group cursor-pointer active:scale-[0.99]"
                  >
                    <svg className="w-6 h-6 flex-shrink-0" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                    <div className="flex flex-col text-left">
                      <div className="flex items-center gap-1.5 font-extrabold text-slate-900 group-hover:text-dlu-primary text-sm sm:text-base">
                        <span>Đăng nhập với Google DLU</span>
                        <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-dlu-primary transition" />
                      </div>
                      <span className="text-[11px] text-dlu-accent font-bold">
                        Chỉ cho phép tài khoản @dlu.edu.vn
                      </span>
                    </div>
                  </button>
                  <p className="text-[11px] text-slate-500 text-center mt-2.5 leading-relaxed">
                    Chỉ sinh viên có trong danh sách của Khoa mới đăng nhập được. Cần hỗ trợ:{' '}
                    <a
                      href={`mailto:${import.meta.env.VITE_ADMIN_CONTACT_EMAIL || 'khaosat@dlu.edu.vn'}`}
                      className="text-dlu-primary font-semibold underline"
                    >
                      {import.meta.env.VITE_ADMIN_CONTACT_EMAIL || 'khaosat@dlu.edu.vn'}
                    </a>
                  </p>
                </div>

                {/* Hộp thông tin hướng dẫn & cam kết bảo mật */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5 text-xs text-slate-600">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-dlu-primary flex-shrink-0 mt-0.5" />
                    <span>
                      Xác thực tập trung qua cổng Google Workspace Trường Đại học Đà Lạt (<strong className="font-mono text-dlu-primary">@dlu.edu.vn</strong>).
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <UserCheck className="w-4 h-4 text-dlu-primary flex-shrink-0 mt-0.5" />
                    <span>
                      Tự động nhận diện vai trò (Sinh viên / Cán bộ khảo sát / Quản trị viên) và đồng bộ thông tin Khoa, Lớp, Khóa.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Lock className="w-4 h-4 text-dlu-primary flex-shrink-0 mt-0.5" />
                    <span>
                      Cam kết bảo mật danh tính và hỗ trợ chế độ khảo sát ẩn danh.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
