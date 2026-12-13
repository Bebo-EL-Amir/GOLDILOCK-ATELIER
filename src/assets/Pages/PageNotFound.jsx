import { Link } from 'react-router-dom';
import { FaArrowLeft, FaBriefcase } from 'react-icons/fa';

export default function PageNotFound() {
  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-[#2e353c] text-white Arial p-4 sm:p-6 lg:p-8 overflow-hidden">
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

      {/* Main 404 Card */}
      <div className="relative z-10 w-full max-w-md my-8 text-center">
        <div className="relative backdrop-blur-2xl bg-div/80 border border-div/70 shadow-2xl rounded-3xl p-8 sm:p-10 transition-all duration-300 hover:border-div/80">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#38A1C7] to-[#1288e2] border-2 border-[#FFD700] shadow-lg shadow-primare/20 mb-4">
            <FaBriefcase className="text-white text-2xl" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-2">
               <span className="text-[#38A1C7]">Art</span><span className='text-logoWhite'>moonbites</span>
          </h1>
          <h2 className="text-6xl font-extrabold text-[#FFD700] my-4">404</h2>
          <p className="text-lg font-semibold text-white">Page Not Found</p>
          <p className="text-sm text-second/80 mt-2 mb-6">
            The page you are looking for doesn't exist or has been moved.
          </p>

          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl text-div font-semibold text-base bg-second hover:opacity-95 transition-all duration-200 cursor-pointer active:scale-[0.99] border border-primare"
          >
            <FaArrowLeft className="text-sm text-[#38A1C7]" />
            <span>Return to Homepage</span>
          </Link>
        </div>

        <p className="text-center text-xs text-white mt-5">
          Join thousands of spacers and clients on Workspace.
        </p>
      </div>
    </div>
  );
}
