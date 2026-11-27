import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { 
  FaEnvelope, 
  FaLock, 
  FaEye, 
  FaEyeSlash, 
  FaArrowLeft, 
  FaSpinner, 
  FaBriefcase 
} from 'react-icons/fa';
import { FcGoogle } from 'react-icons/fc';

const loginSchema = Yup.object().shape({
  email: Yup.string()
    .email('Please enter a valid email address')
    .required('Email address is required'),
  password: Yup.string()
    .min(6, 'Password must be at least 6 characters')
    .required('Password is required'),
  rememberMe: Yup.boolean(),
});

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const redirectPath = location.state?.from || '/';

  const formik = useFormik({
    initialValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
    validationSchema: loginSchema,
    onSubmit: async (values, { setSubmitting }) => {
      try {
        await new Promise((resolve) => setTimeout(resolve, 800));

        login(values.email, values.rememberMe);

        toast.success(`Welcome back, ${values.email.split('@')[0]}!`, {
          duration: 3000,
          icon: '✨',
        });

        setTimeout(() => {
          navigate(redirectPath);
        }, 500);
      } catch {
        toast.error('Failed to log in. Please check your credentials.');
      } finally {
        setSubmitting(false);
      }
    },
  });

  const handleSocialLogin = (provider) => {
    toast.loading(`Connecting with ${provider}...`, { duration: 1000 });
    setTimeout(() => {
      const email = `${provider.toLowerCase()}user@GOLDILOCK ATELIER.com`;
      const name = `${provider} User`;
      login(email, true, name);
      toast.success(`Logged in with ${provider}!`);
      navigate(redirectPath);
    }, 1000);
  };

  const inputClass = (touched, error) =>
    `w-full pl-10 pr-4 py-2.5 rounded-xl bg-div/60 border text-white placeholder-second/50 text-sm focus:outline-none focus:ring-2 transition-all ${
      touched && error
        ? 'border-rose-500 focus:ring-rose-500/40 focus:border-rose-500'
        : 'border-second focus:ring-[#38A1C7]/50 focus:border-[#38A1C7]'
    }`;

  const passwordInputClass = (touched, error) =>
    `w-full pl-10 pr-11 py-2.5 rounded-xl bg-div/60 border text-white placeholder-second/50 text-sm focus:outline-none focus:ring-2 transition-all ${
      touched && error
        ? 'border-rose-500 focus:ring-rose-500/40 focus:border-rose-500'
        : 'border-second focus:ring-[#38A1C7]/50 focus:border-[#38A1C7]'
    }`;

  return (
    <div className="relative min-h-[100svh] w-full flex items-center justify-center bg-[#2e353c] text-white font-sans px-3 py-20 sm:px-6 sm:py-10 lg:px-8 overflow-x-hidden">
      {/* Decorative ambient background glows */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-[#313e49]/15 rounded-full blur-3xl pointer-events-none animate-pulse" />
      <div 
        className="absolute -bottom-40 -right-40 w-96 h-96 bg-[#313e49]/20 rounded-full blur-3xl pointer-events-none animate-pulse" 
        style={{ animationDelay: '1s' }} 
      />

      {/* Return to Home button */}
      <Link
        id="btn-back-home"
        to="/"
        className="absolute top-6 left-6 z-20 flex items-center gap-2 text-sm text-white hover:text-second bg-div/60 hover:bg-second/7 border border-second/60 backdrop-blur-md px-4 py-2 rounded-xl transition-all duration-200 group shadow-md"
      >
        <FaArrowLeft className="group-hover:-translate-x-1 transition-transform duration-200 text-[#38A1C7]" />
        <span>Back to Home</span>
      </Link>

      {/* Main Login Card */}
      <div className="relative z-10 w-full max-w-md my-8">
        <div className="relative backdrop-blur-2xl bg-div/80 border border-div/70 shadow-2xl rounded-3xl p-6 sm:p-8 sm:py-10 transition-all duration-300 hover:border-div/80">
          
          {/* Top Brand Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#38A1C7] to-[#1288e2] border-2 border-[#FFD700] shadow-lg shadow-primare/20 mb-3">
              <FaBriefcase className="text-white text-2xl" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              <span className='block'>GOLDILOCK</span>
              <span className="text-[#38A1C7] block">ATELIER</span>
            </h1>
            <p className="text-sm text-white mt-1">
              Sign in to access your creative workspace
            </p>
          </div>

          {/* Social Logins */}
          <div className="flex justify-center items-center gap-3 mb-6">
            <button
              id="btn-google-login"
              type="button"
              onClick={() => handleSocialLogin('Google')}
              className="flex items-center justify-center gap-2.5 w-full p-3 rounded-xl bg-div/80 hover:bg-div/80 border border-white hover:border-white text-xm font-medium transition-all duration-200 cursor-pointer active:scale-95 text-white shadow-sm"
            >
              <FcGoogle className="text-2xl" />
              <span>Google</span>
            </button>
          </div>

          {/* Divider */}
          <div className="relative flex items-center justify-center mb-6">
            <div className="border-t border-second/80 w-full" />
            <span className="bg-div/25 px-3 text-xs text-white uppercase tracking-wider font-semibold">
              <span className="pl-[10px]">Or</span> email
            </span>
            <div className="border-t border-second/80 w-full" />
          </div>

          {/* Form */}
          <form onSubmit={formik.handleSubmit} className="space-y-5" noValidate>
            
            {/* Email Field */}
            <div>
              <label 
                htmlFor="login-email" 
                className="block text-xs uppercase tracking-wider text-white mb-2"
              >
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white">
                  <FaEnvelope className="text-sm" />
                </div>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={formik.values.email}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  className={inputClass(formik.touched.email, formik.errors.email)}
                />
              </div>
              {formik.touched.email && formik.errors.email && (
                <p className="mt-1.5 text-xs text-rose-400 flex items-center gap-1 Arial">
                  {formik.errors.email}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label 
                  htmlFor="login-password" 
                  className="block text-xs uppercase tracking-wider text-white"
                >
                  Password
                </label>
                <Link
                  id="btn-forgot-password"
                  to="/forgot-password"
                  className="text-xs text-[#38A1C7] hover:text-[#63cbf5] hover:underline transition-colors cursor-pointer"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white">
                  <FaLock className="text-sm" />
                </div>
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={formik.values.password}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  className={passwordInputClass(formik.touched.password, formik.errors.password)}
                />
                <button
                  id="btn-toggle-password"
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

            {/* Remember Me Checkbox */}
            <div className="flex items-center">
              <input
                id="rememberMe"
                name="rememberMe"
                type="checkbox"
                checked={formik.values.rememberMe}
                onChange={formik.handleChange}
                className="mt-0.5 w-4 h-4 rounded border-white text-[#38A1C7] focus:ring-[#38A1C7] bg-white/60 cursor-pointer accent-[#38A1C7]"
              />
              <label 
                htmlFor="rememberMe" 
                className="ml-2.5 text-sm text-white cursor-pointer select-none"
              >
                Remember me on this device
              </label>
            </div>

            {/* Submit Button */}
            <button
              id="btn-login-submit"
              type="submit"
              disabled={formik.isSubmitting}
              className="w-full relative flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-div font-semibold text-base bg-second hover:opacity-95 transition-all duration-200 cursor-pointer active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed border border-primare"
            >
              {formik.isSubmitting ? (
                <>
                  <FaSpinner className="animate-spin text-bold" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </button>
          </form>

          {/* Footer: Register link */}
          <div className="mt-8 text-center pt-6 border-t border-second">
            <p className="text-sm text-second">
              Don&apos;t have an account yet?{' '}
              <Link 
                id="link-register"
                to="/register" 
                className="font-semibold text-primare hover:text-primare hover:underline transition-colors"
              >
                Create an account
              </Link>
            </p>
          </div>

        </div>

        {/* Small terms note */}
        <p className="text-center text-xs text-white mt-5">
          By signing in, you agree to Workspace{' '}
          <a href="#" className="text-[#38A1C7] hover:text-[#63cbf5] hover:underline">Terms of Service</a> &{' '}
          <a href="#" className="text-[#38A1C7] hover:text-[#63cbf5] hover:underline">Privacy Policy</a>.
        </p>
      </div>
    </div>
  );
}
