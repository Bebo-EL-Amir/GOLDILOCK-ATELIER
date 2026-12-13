import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import toast from 'react-hot-toast';
import {
  FaLock,
  FaEye,
  FaEyeSlash,
  FaArrowLeft,
  FaSpinner,
  FaShieldAlt,
  FaCheckCircle,
} from 'react-icons/fa';

const resetPasswordSchema = Yup.object().shape({
  password: Yup.string()
    .min(6, 'Password must be at least 6 characters')
    .required('New password is required'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('password')], 'Passwords do not match')
    .required('Please confirm your new password'),
});

export default function ResetPassword() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [searchParams] = useSearchParams();
  const emailFromUrl = searchParams.get('email');
  const navigate = useNavigate();

  const formik = useFormik({
    initialValues: {
      password: '',
      confirmPassword: '',
    },
    validationSchema: resetPasswordSchema,
    onSubmit: async (values, { setSubmitting }) => {
      try {
        await new Promise((resolve) => setTimeout(resolve, 1200));

        localStorage.setItem('user_password', values.password);

        toast.success('Password reset successfully! Redirecting to sign in...', {
          icon: '🎉',
          duration: 3000,
        });

        setTimeout(() => {
          navigate('/login');
        }, 1500);
      } catch {
        toast.error('Failed to reset password. Please try again.');
      } finally {
        setSubmitting(false);
      }
    },
  });

  const handleQuickDemo = () => {
    formik.setValues({
      password: 'NewStrongPassword123!',
      confirmPassword: 'NewStrongPassword123!',
    });
    toast('Demo password filled!', { icon: '🔑' });
  };

  const passwordInputClass = (touched, error) =>
    `w-full pl-10 pr-11 py-2.5 rounded-xl bg-div/60 border text-white placeholder-second/50 text-sm focus:outline-none focus:ring-2 transition-all ${
      touched && error
        ? 'border-rose-500 focus:ring-rose-500/40 focus:border-rose-500'
        : 'border-second focus:ring-[#38A1C7]/50 focus:border-[#38A1C7]'
    }`;

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-[#2e353c] text-white Arial p-4 sm:p-6 lg:p-8 overflow-hidden">
      {/* Decorative ambient background glows */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-[#313e49]/15 rounded-full blur-3xl pointer-events-none animate-pulse" />
      <div
        className="absolute -bottom-40 -right-40 w-96 h-96 bg-[#313e49]/20 rounded-full blur-3xl pointer-events-none animate-pulse"
        style={{ animationDelay: '1s' }}
      />

      {/* Return to Sign In button */}
      <Link
        id="btn-back-login"
        to="/login"
        className="absolute top-6 left-6 z-20 flex items-center gap-2 text-sm text-white hover:text-second bg-div/60 hover:bg-second/7 border border-second/60 backdrop-blur-md px-4 py-2 rounded-xl transition-all duration-200 group shadow-md"
      >
        <FaArrowLeft className="group-hover:-translate-x-1 transition-transform duration-200 text-[#38A1C7]" />
        <span>Back to Sign In</span>
      </Link>

      {/* Main Reset Card */}
      <div className="relative z-10 w-full max-w-md my-8">
        <div className="relative backdrop-blur-2xl bg-div/80 border border-div/70 shadow-2xl rounded-3xl p-6 sm:p-8 sm:py-10 transition-all duration-300 hover:border-div/80">
          
          {/* Top Brand Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#38A1C7] to-[#1288e2] border-2 border-[#FFD700] shadow-lg shadow-primare/20 mb-3">
              <FaShieldAlt className="text-white text-2xl" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              ART<span className="text-[#38A1C7]">SPACE</span>
            </h1>
            <p className="text-sm text-white mt-1">
              {emailFromUrl ? (
                <span>
                  Setting new password for{' '}
                  <span className="text-[#38A1C7] font-medium">{emailFromUrl}</span>
                </span>
              ) : (
                'Create a new, strong password for your account'
              )}
            </p>
          </div>

          {/* Quick Demo Pill */}
          <div className="mb-6 flex justify-center">
            <button
              id="btn-quick-demo-reset"
              type="button"
              onClick={handleQuickDemo}
              className="inline-flex items-center gap-2 text-xs font-medium px-3.5 py-1.5 rounded-full bg-[#38A1C7]/15 text-[#63cbf5] border border-[#38A1C7]/30 hover:bg-[#38A1C7]/25 transition-all cursor-pointer hover:border-[#38A1C7]/50 active:scale-95"
            >
              <FaCheckCircle className="text-[#FFD700]" />
              <span>Fill New Demo Password</span>
            </button>
          </div>

          {/* Form */}
          <form onSubmit={formik.handleSubmit} className="space-y-5" noValidate>
            {/* New Password */}
            <div>
              <label
                htmlFor="reset-password"
                className="block text-xs uppercase tracking-wider text-white mb-2"
              >
                New Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white">
                  <FaLock className="text-sm" />
                </div>
                <input
                  id="reset-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Enter new password"
                  value={formik.values.password}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  className={passwordInputClass(
                    formik.touched.password,
                    formik.errors.password
                  )}
                />
                <button
                  id="btn-toggle-reset-password"
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-white hover:text-white cursor-pointer transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <FaEyeSlash className="text-sm" /> : <FaEye className="text-sm" />}
                </button>
              </div>
              {formik.touched.password && formik.errors.password && (
                <p className="mt-1.5 text-xs text-rose-400 flex items-center gap-1 Arial">
                  {formik.errors.password}
                </p>
              )}
            </div>

            {/* Confirm New Password */}
            <div>
              <label
                htmlFor="reset-confirm-password"
                className="block text-xs uppercase tracking-wider text-white mb-2"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white">
                  <FaLock className="text-sm" />
                </div>
                <input
                  id="reset-confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Confirm new password"
                  value={formik.values.confirmPassword}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  className={passwordInputClass(
                    formik.touched.confirmPassword,
                    formik.errors.confirmPassword
                  )}
                />
                <button
                  id="btn-toggle-reset-confirm"
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-white hover:text-white cursor-pointer transition-colors"
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <FaEyeSlash className="text-sm" /> : <FaEye className="text-sm" />}
                </button>
              </div>
              {formik.touched.confirmPassword && formik.errors.confirmPassword && (
                <p className="mt-1.5 text-xs text-rose-400 flex items-center gap-1 Arial">
                  {formik.errors.confirmPassword}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              id="btn-reset-submit"
              type="submit"
              disabled={formik.isSubmitting}
              className="w-full relative flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-div font-semibold text-base bg-second hover:opacity-95 transition-all duration-200 cursor-pointer active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed border border-primare"
            >
              {formik.isSubmitting ? (
                <>
                  <FaSpinner className="animate-spin text-bold" />
                  <span>Updating password...</span>
                </>
              ) : (
                <span>Update Password</span>
              )}
            </button>
          </form>

          {/* Footer */}
          <div className="mt-8 text-center pt-6 border-t border-second">
            <p className="text-sm text-second">
              Remembered your password?{' '}
              <Link
                id="link-reset-to-login"
                to="/login"
                className="font-semibold text-primare hover:text-primare hover:underline transition-colors"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>

        {/* Small terms note */}
        <p className="text-center text-xs text-white mt-5">
          Join thousands of spacers and clients on Workspace.
        </p>
      </div>
    </div>
  );
}
