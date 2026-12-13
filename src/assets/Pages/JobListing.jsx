import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaBuilding,
  FaChevronDown,
  FaClock,
  FaFilter,
  FaMapMarkerAlt,
  FaSearch,
  FaTimes,
} from 'react-icons/fa';
import { JOBS_DATA } from '../../services/jobsData';


const FILTER_GROUPS = [
  {
    key: 'Experience level',
    label: 'Experience level',
    options: ['Junior', 'Middle', 'Senior'],
  },

  {
    key: 'Job Type',
    label: 'Job Type',
    options: ['Permanent', 'Contract', 'Freelance'],
  },
  {
    key: 'Industry',
    label: 'Industry',
    options: ['Advertising/Marketing', 'Aerospace', 'Animation', 'ArchViz', 'AR/VR', 'Asset creation', 'Automotive', 'Board Games', 'Education', 'Events', 'Fashion Design', 'Film/TV','Games','Metaverse','Product Design','Publishing','Social Media','Software Development','Other'],
  },

    {
    key: 'Tags',
    label: 'Tags',
    options: ['Animation', 'ArchViz', 'Art Direction','Asset Design', 'Character Art','Cinematics','Concept Art','Creature design','Digital Sculpture','Environment Design','Generalist','Graphic Design','Hard Surface','Illustration','Level design','Lighting Art','Management/Production','Matte Art','Photogrammetry / Photometry','Pipeline','Props and assets','Rendering','Rigging','Technical Art','Texturing','UI/UX','Vehicles','VFX','Weapons'],
  },
];

const INITIAL_FILTERS = Object.fromEntries(
  FILTER_GROUPS.map((group) => [group.key, []])
);

export default function JobListing() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [searchQuery, setSearchQuery] = useState('');
  const [openKey, setOpenKey] = useState(null);
  const containerRef = useRef(null);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    Object.values(filters).some((arr) => arr.length > 0);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpenKey(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleOption = (key, option) => {
    setFilters((prev) => {
      const current = prev[key];
      const next = current.includes(option)
        ? current.filter((item) => item !== option)
        : [...current, option];
      return { ...prev, [key]: next };
    });
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    setSearchQuery('');
    setOpenKey(null);
  };

  // Filter and sort jobs from newest to oldest
  const filteredJobs = JOBS_DATA.filter((job) => {
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      job.title.toLowerCase().includes(query) ||
      job.company.toLowerCase().includes(query) ||
      job.description.toLowerCase().includes(query);

    const expSelected = filters['Experience level'] || [];
    const matchesExp =
      expSelected.length === 0 || expSelected.includes(job.experienceLevel);

    return matchesSearch && matchesExp;
  }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const leftJobs = filteredJobs.filter((_, idx) => idx % 2 === 0);
  const rightJobs = filteredJobs.filter((_, idx) => idx % 2 === 1);

  const renderJobCard = (job) => (
    <button
      key={job.id}
      type="button"
      onClick={() => navigate(`/job/${job.id}`)}
      className="w-full text-left rounded-2xl border border-white/10 bg-white/5 p-4 transition hover:border-primare/60 hover:bg-white/10 cursor-pointer"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-primare/20 px-2.5 py-0.5 text-xs font-semibold text-primare">
          {job.experienceLevel}
        </span>
        <span className="flex items-center gap-1 text-xs text-slate-400">
          <FaClock className="text-[11px]" />
          {new Date(job.createdAt).toLocaleDateString()}
        </span>
      </div>

      <h3 className="text-base font-bold text-white">{job.title}</h3>

      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-300">
        <span className="flex items-center gap-1">
          <FaBuilding className="text-primare" />
          {job.company}
        </span>
        <span className="flex items-center gap-1">
          <FaMapMarkerAlt className="text-primare" />
          {job.location}
        </span>
      </div>

      <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
        {job.description}
      </p>
    </button>
  );

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 text-slate-100">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] underline underline-offset-[10px] decoration-primare text-second">
          Job Listing
        </h1>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/10"
          >
            <FaTimes className="text-[11px]" />
            Reset Filters
          </button>
        )}
      </div>


      {/* 5 Filter Dropdown Menus with Checkboxes */}
      <div
        ref={containerRef}
        className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm"
      >
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          <FaFilter className="text-primare" />
          <span>Filters</span>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
          {FILTER_GROUPS.map((group) => {
            const selected = filters[group.key];
            const isOpen = openKey === group.key;

            return (

              <div key={group.key} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenKey(isOpen ? null : group.key)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm transition ${
                    isOpen || selected.length > 0
                      ? 'border-primare bg-[#232930] text-slate-100'
                      : 'border-white/15 bg-[#232930] text-slate-200 hover:border-white/30'
                  }`}
                >
                  <span className="truncate">
                    {group.label}
                    {selected.length > 0 && (
                      <span className="ml-2 rounded-full bg-primare/20 px-2 py-0.5 text-xs font-semibold text-primare">
                        {selected.length}
                      </span>
                    )}
                  </span>
                  <FaChevronDown
                    className={`ml-2 shrink-0 text-xs text-slate-400 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                

                {isOpen && (
                  <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-white/15 bg-[#232930] shadow-xl">
                    <div className="max-h-52 overflow-y-auto p-2">
                      {group.options.map((option) => {
                        const checked = selected.includes(option);
                        return (
                          <label
                            key={option}
                            className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-200 transition hover:bg-white/10"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleOption(group.key, option)}
                              className="h-4 w-4 cursor-pointer rounded border-white/30 bg-transparent accent-primare"
                            />
                            <span className="truncate">{option}</span>
                          </label>
                        );
                      })}
                    </div>

                    <div className="border-t border-white/10 p-2">
                      <button
                        type="button"
                        disabled={selected.length === 0}
                        onClick={() =>
                          setFilters((prev) => ({ ...prev, [group.key]: [] }))
                        }
                        className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                       
                        Reset
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          </div>

          {/* Search Bar */}
          <div className="relative w-full lg:w-72 shrink-0">
            <FaSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search jobs..."
              className="w-full rounded-xl border border-white/15 bg-[#232930] py-2.5 pl-9 pr-9 text-sm text-slate-100 placeholder-slate-400 outline-none transition focus:border-primare focus:ring-1 focus:ring-primare/40"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-200"
              >
                <FaTimes />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Two-Column Scrollable Job Lists (Newest to Oldest) */}
      {filteredJobs.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-10 text-center text-sm text-slate-400">
          No jobs match your current filters.
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="max-h-[65vh] space-y-3 overflow-y-auto pr-1">
            {leftJobs.map(renderJobCard)}
          </div>
          <div className="max-h-[65vh] space-y-3 overflow-y-auto pr-1">
            {rightJobs.map(renderJobCard)}
          </div>
        </div>
      )}
    </div>
  );
}
