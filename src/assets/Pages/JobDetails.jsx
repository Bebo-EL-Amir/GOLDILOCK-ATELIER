import { useNavigate, useParams } from 'react-router-dom';
import {
  FaArrowLeft,
  FaBriefcase,
  FaBuilding,
  FaCheckCircle,
  FaClock,
  FaMapMarkerAlt,
  FaMoneyBillWave,
} from 'react-icons/fa';
import { JOBS_DATA } from '../../services/jobsData';

export default function JobDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const job = id
    ? JOBS_DATA.find((item) => item.id === id)
    : JOBS_DATA[0];

  if (!job) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center justify-center gap-4 px-4 py-20 text-slate-300">
        <p className="text-lg font-semibold">Job not found</p>
        <button
          type="button"
          onClick={() => navigate('/jobListing')}
          className="flex items-center gap-2 rounded-xl bg-primare px-4 py-2 text-sm font-semibold text-slate-900 transition hover:opacity-90"
        >
          <FaArrowLeft /> Back to Job Listing
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 text-slate-100">
      <button
        type="button"
        onClick={() => navigate('/jobListing')}
        className="mb-6 flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm text-slate-300 transition hover:bg-white/10"
      >
        <FaArrowLeft className="text-xs" />
        Back to Jobs
      </button>

      <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm sm:p-8">
        {/* Header */}
        <div className="border-b border-white/10 pb-6">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-primare/20 px-3 py-1 text-xs font-semibold text-primare">
              {job.experienceLevel}
            </span>
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-slate-300">
              {job.type}
            </span>
          </div>

          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            {job.title}
          </h1>

          <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-300">
            <span className="flex items-center gap-1.5">
              <FaBuilding className="text-primare" />
              {job.company}
            </span>
            <span className="flex items-center gap-1.5">
              <FaMapMarkerAlt className="text-primare" />
              {job.location}
            </span>
            <span className="flex items-center gap-1.5">
              <FaMoneyBillWave className="text-primare" />
              {job.salary}
            </span>
            <span className="flex items-center gap-1.5">
              <FaClock className="text-primare" />
              {new Date(job.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>

        {/* Description */}
        <section className="mt-6">
          <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold text-second">
            <FaBriefcase className="text-sm" />
            Job Description
          </h2>
          <p className="leading-relaxed text-slate-300">{job.description}</p>
        </section>

        {/* Requirements */}
        <section className="mt-6">
          <h2 className="mb-3 text-lg font-semibold text-second">
            Requirements
          </h2>
          <ul className="space-y-2.5">
            {job.requirements.map((req, index) => (
              <li
                key={index}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-300"
              >
                <FaCheckCircle className="mt-1 shrink-0 text-primare" />
                <span>{req}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
