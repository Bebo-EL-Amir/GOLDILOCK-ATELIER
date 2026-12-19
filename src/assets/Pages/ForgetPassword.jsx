import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import toast from 'react-hot-toast';
import {
  FaEnvelope,
  FaArrowLeft,
  FaSpinner,
  FaKey,
  FaCheckCircle,
} from 'react-icons/fa';

const forgotPasswordSchema = Yup.object().shape({
  email: Yup.string()
    .email('Please enter a valid email address')
    .required('Email address is required'),
});

export default function ForgetPassword() {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');
  const navigate = useNavigate();

  const formik = useFormik({
    initialValues: {
      email: '',
    },
    validationSchema: forgotPasswordSchema,
    onSubmit: async (values, { setSubmitting }) => {
      try {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        setSubmittedEmail(values.email);
        setIsSubmitted(true);
        toast.success(`Reset link sent to ${values.email}!`, {
          icon: '📧',
          duration: 4000,
        });
      } catch {
        toast.error('Failed to send reset link. Please try again.');
      } finally {
        setSubmitting(false);
      }
    },
  });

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

      {/* Main Card */}
      <div className="relative z-10 w-full max-w-md my-8">
        <div className="relative backdrop-blur-2xl bg-div/80 border border-div/70 shadow-2xl rounded-3xl p-6 sm:p-8 sm:py-10 transition-all duration-300 hover:border-div/80">
          
          {/* Top Brand Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#38A1C7] to-[#1288e2] border-2 border-[#FFD700] shadow-lg shadow-primare/20 mb-3">
              <FaKey className="text-white text-2xl" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              ART<span className="text-[#38A1C7]">SPACE</span>
            </h1>
            <p className="text-sm text-white mt-1">
              {isSubmitted
                ? 'Check your email for reset instructions'
                : 'Enter your email to receive a password reset link'}
            </p>
          </div>

          {!isSubmitted ? (
            <>
              {/* Form */}
              <form onSubmit={formik.handleSubmit} className="space-y-5" noValidate>
                {/* Email Field */}
                <div>
                  <label
                    htmlFor="forgot-email"
                    className="block text-xs uppercase tracking-wider text-white mb-2"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white">
                      <FaEnvelope className="text-sm" />
                    </div>
                    <input
                      id="forgot-email"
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

                {/* Submit Button */}
                <button
                  id="btn-forgot-submit"
                  type="submit"
                  disabled={formik.isSubmitting}
                  className="w-full relative flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-div font-semibold text-base bg-second hover:opacity-95 transition-all duration-200 cursor-pointer active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed border border-primare"
                >
                  {formik.isSubmitting ? (
                    <>
                      <FaSpinner className="animate-spin text-bold" />
                      <span>Sending reset link...</span>
                    </>
                  ) : (
                    <span>Send Reset Link</span>
                  )}
                </button>
              </form>
            </>
          ) : (
            /* Confirmation state */
            <div className="space-y-6 text-center">
              <div className="p-4 rounded-2xl bg-div/60 border border-second/60 text-left">
                <div className="flex items-start gap-3">
                  <FaCheckCircle className="text-[#FFD700] text-xl shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-white">Reset Link Dispatched</h3>
                    <p className="text-xs text-white mt-1 leading-relaxed">
                      Instructions have been sent to{' '}
                      <span className="text-[#38A1C7] font-semibold">{submittedEmail}</span>.
                      Check your inbox to proceed.
                    </p>
                  </div>
                </div>
              </div>

              {/* Action to proceed to reset password */}
              <button
                type="button"
                onClick={() => navigate(`/reset-password?email=${encodeURIComponent(submittedEmail)}`)}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-div font-semibold text-base bg-second hover:opacity-95 transition-all duration-200 cursor-pointer active:scale-[0.99] border border-primare"
              >
                <span>Proceed to Reset Password</span>
              </button>

              <button
                type="button"
                onClick={() => setIsSubmitted(false)}
                className="text-xs text-[#38A1C7] hover:text-[#63cbf5] hover:underline transition-colors cursor-pointer"
              >
                Didn't receive the email? Try again
              </button>
            </div>
          )}

          {/* Footer links */}
          <div className="mt-8 text-center pt-6 border-t border-second">
            <p className="text-sm text-second">
              Remember your password?{' '}
              <Link
                id="link-back-login"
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
