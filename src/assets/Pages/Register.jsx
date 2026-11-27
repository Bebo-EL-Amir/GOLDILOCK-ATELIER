import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import {
  FaUser,
  FaEnvelope,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaArrowLeft,
  FaSpinner,
  FaBriefcase,
} from 'react-icons/fa';
import { FcGoogle } from 'react-icons/fc';

const registerSchema = Yup.object().shape({
  fullName: Yup.string()
    .min(3, 'Name must be at least 3 characters')
    .required('Full name is required'),
  email: Yup.string()
    .email('Please enter a valid email address')
    .required('Email address is required'),
  password: Yup.string()
    .required('Password is required')
    .min(6, 'Password must be at least 6 characters')
    .max(15, 'Password must not exceed 15 characters')
    .matches(/[A-Z]/, 'Password must contain at least one capital letter')
    .matches(/[0-9]/, 'Password must contain at least one number')
    .matches(
      /[^A-Za-z0-9]/,
      'Password must contain at least one special character'
    )
    .matches(
      /^(?!.*\d{2}).*$/,
      'Password must not contain consecutive numbers'
    ),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('password')], 'Passwords do not match')
    .required('Please confirm your password'),
  agreeToTerms: Yup.boolean().oneOf(
    [true],
    'You must accept the Terms of Service'
  ),
});

export default function Register() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const navigate = useNavigate();
  const { registerUser } = useAuth();

  const formik = useFormik({
    initialValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      agreeToTerms: false,
    },
    validationSchema: registerSchema,
    onSubmit: async (values, { setSubmitting }) => {
      try {
        await new Promise((resolve) => setTimeout(resolve, 800));

        registerUser(values.fullName, values.email);
        localStorage.setItem('user_name', values.fullName);
        localStorage.setItem('user_email', values.email);

        toast.success(`Account created, ${values.fullName.split(' ')[0]}!`, {
          duration: 3000,
          icon: '✨',
        });

        setTimeout(() => {
          navigate('/login');
        }, 500);
      } catch {
        toast.error('Failed to create your account. Please try again.');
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
      registerUser(name, email);
      localStorage.setItem('user_name', name);
      localStorage.setItem('user_email', email);
      toast.success(`Signed up with ${provider}!`);
      navigate('/login');
    }, 1000);
  };

  const inputClass = (touched, error) =>
    `w-full pl-10 pr-4 py-2.5 rounded-xl bg-div/60 border text-white placeholder-second/50 text-sm focus:outline-none focus:ring-2 transition-all ${
      touched && error
        ? 'border-rose-500 focus:ring-rose-500/40 focus:border-rose-500'
        : 'border-second focus:ring-[#38A1C7]/50 focus:border-[#38A1C7]'
    }`;

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-[#2e353c] text-white Arial p-4 sm:p-6 lg:p-8 overflow-hidden">
      {/* Decorative ambient background glows */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-[#313e49]/15 rounded-full blur-3xl pointer-events-none animate-pulse" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-[#313e49]/20 rounded-full blur-3xl pointer-events-none animate-pulse" style={{ animationDelay: '1s' }} />
      {/* <div className="absolute top-1/2 left-1/2 -trandiv-x-1/2 -trandiv-y-1/2 w-[550px] h-[550px] bg-gradient-to-tr from-[#FFD700]/10 to-transparent rounded-full blur-3xl pointer-events-none" /> */}

      {/* Return to Home button */}
      <Link
        id="btn-back-home"
        to="/"
        className="absolute top-6 left-6 z-20 flex items-center gap-2 text-sm text-white hover:text-second bg-div/60 hover:bg-second/7 border border-second/60 backdrop-blur-md px-4 py-2 rounded-xl transition-all duration-200 group shadow-md"
      >
        <FaArrowLeft className="group-hover:-translate-x-1 transition-transform duration-200 text-[#38A1C7]" />
        <span>Back to Home</span>
      </Link>

      {/* Main Register Card */}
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
              Create your account and start finding creative work
            </p>
          </div>

          {/* Social Signups */}
          <div className="flex justify-center items-center gap-3 mb-6">
            <button
              id="btn-google-register"
              type="button"
              onClick={() => handleSocialLogin('Google')}
              className="flex items-center justify-center gap-2.5 w-full p-3 rounded-xl bg-div/80 hover:bg-div/80 border border-white hover:border-white text-xm font-medium transition-all duration-200 cursor-pointer active:scale-95 text-white shadow-sm"
            >
              <FcGoogle className="text-2xl" />
              <span>Google</span>
            </button>
            {/* <button
              id="btn-github-register"
              type="button"
              onClick={() => handleSocialLogin('GitHub')}
              className="flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl bg-div-800/80 hover:bg-div-700/80 border border-div-700 hover:border-div-500 text-sm font-medium transition-all duration-200 cursor-pointer active:scale-95 text-div-200 shadow-sm"
            >
              <FaGithub className="text-lg" />
              <span>GitHub</span>
            </button> */}
          </div>

          {/* Divider */}
          <div className="relative flex items-center justify-center mb-6">
            <div className="border-t border-second/80 w-full" />
            <span className="bg-div/25 px-3 text-xs text-white uppercase tracking-wider font-semibold">
               <span className='pl-[10px]'>Or</span> email
            </span>
            <div className="border-t border-second/80 w-full" />
          </div>

          {/* Form */}
          <form onSubmit={formik.handleSubmit} className="space-y-5" noValidate>
            {/* Full Name Field */}
            <div>
              <label
                htmlFor="register-name"
                className="block text-xs uppercase tracking-wider text-white mb-2"
              >
                Full Name
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white">
                  <FaUser className="text-sm" />
                </div>
                <input
                  id="register-name"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="John Doe"
                  value={formik.values.fullName}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  className={inputClass(
                    formik.touched.fullName,
                    formik.errors.fullName
                  )}
                />
              </div>
              {formik.touched.fullName && formik.errors.fullName && (
                <p className="mt-1.5 text-xs text-rose-400 flex items-center gap-1 Arial">
                  {formik.errors.fullName}
                </p>
              )}
            </div>

            {/* Email Field */}
            <div>
              <label
                htmlFor="register-email"
                className="block text-xs uppercase tracking-wider text-white mb-2"
              >
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white">
                  <FaEnvelope className="text-sm" />
                </div>
                <input
                  id="register-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={formik.values.email}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  className={inputClass(
                    formik.touched.email,
                    formik.errors.email
                  )}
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
              <label
                htmlFor="register-password"
                className="block text-xs uppercase tracking-wider text-white mb-2"
              >
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white">
                  <FaLock className="text-sm" />
                </div>
                <input
                  id="register-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Create a password"
                  value={formik.values.password}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  className={`w-full pl-10 pr-11 py-2.5 rounded-xl bg-div/60 border text-white placeholder-gray-400 text-sm focus:outline-none focus:ring-2 transition-all ${
                    formik.touched.password && formik.errors.password
                      ? 'border-rose-500 focus:ring-rose-500/40 focus:border-rose-500'  
                      : 'border-second focus:ring-[#38A1C7]/50 focus:border-[#38A1C7]'
                  }`}
                />
                <button
                  id="btn-toggle-register-password"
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

            {/* Confirm Password Field */}
            <div>
              <label
                htmlFor="register-confirm-password"
                className="block text-xs uppercase tracking-wider text-white mb-2"
              >
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white">
                  <FaLock className="text-sm" />
                </div>
                <input
                  id="register-confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Repeat your password"
                  value={formik.values.confirmPassword}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  className={`w-full pl-10 pr-11 py-2.5 rounded-xl bg-div/60 border text-white placeholder-gray-400 text-sm focus:outline-none focus:ring-2 transition-all ${
                    formik.touched.confirmPassword &&
                    formik.errors.confirmPassword
                      ? 'border-rose-500 focus:ring-rose-500/40 focus:border-rose-500'
                      : 'border-second focus:ring-[#38A1C7]/50 focus:border-[#38A1C7]'
                  }`}
                />
                <button
                  id="btn-toggle-register-confirm-password"
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-white hover:text-white cursor-pointer transition-colors"
                  aria-label={
                    showConfirmPassword ? 'Hide password' : 'Show password'
                  }
                >
                  {showConfirmPassword ? <FaEyeSlash className="text-sm" /> : <FaEye className="text-sm" />}
                </button>
              </div>
              {formik.touched.confirmPassword &&
                formik.errors.confirmPassword && (
                  <p className="mt-1.5 text-xs text-rose-400 flex items-center gap-1 Arial">
                    {formik.errors.confirmPassword}
                  </p>
                )}
            </div>

            {/* Terms Checkbox */}
            <div>
              <div className="flex items-start">
                <input
                  id="agreeToTerms"
                  name="agreeToTerms"
                  type="checkbox"
                  checked={formik.values.agreeToTerms}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  className="mt-0.5 w-4 h-4 rounded border-white text-[#38A1C7] focus:ring-[#38A1C7] bg-white/60 cursor-pointer accent-[#38A1C7]"
                />
                <label
                  htmlFor="agreeToTerms"
                  className="ml-2.5 text-sm text-white cursor-pointer select-none"
                >
                  I agree to the{' '}
                  <a href="#" className="text-[#38A1C7] hover:text-[#63cbf5] hover:underline">
                    Terms of Service
                  </a>{' '}
                  &{' '}
                  <a href="#" className="text-[#38A1C7] hover:text-[#63cbf5] hover:underline">
                    Privacy Policy
                  </a>
                </label>
              </div>
              {formik.touched.agreeToTerms && formik.errors.agreeToTerms && (
                <p className="mt-1.5 text-xs text-rose-400 flex items-center gap-1 Arial">
                  {formik.errors.agreeToTerms}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              id="btn-register-submit"
              type="submit"
              disabled={formik.isSubmitting}
              className="w-full relative flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-div font-semibold text-base bg-second hover:opacity-95  transition-all duration-200 cursor-pointer active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed border border-primare"
            >
              {formik.isSubmitting ? (
                <>
                  <FaSpinner className="animate-spin text-bold" />
                  <span>Creating account...</span>
                </>
              ) : (
                <span>Create Account</span>
              )}
            </button>
          </form>

          {/* Footer: Login link */}
          <div className="mt-8 text-center pt-6 border-t border-second">
            <p className="text-sm text-second">
              Already have an account?{' '}
              <Link
                id="link-login"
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
