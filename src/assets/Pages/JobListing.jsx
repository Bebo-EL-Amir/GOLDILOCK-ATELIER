import { useEffect, useRef, useState } from 'react';
import { FaChevronDown, FaFilter, FaSearch, FaTimes } from 'react-icons/fa';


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
    options: ['Advertising/Marketing', 'Aerospace', 'Animation', 'ArchViz', 'AR/VR', 'Asset creation', 'Automotive', 'Board Games', 'Education', 'Events', 'Fashion Design', 'Film/TV', 'Gambling','Games','Medical Visualization','Metaverse','Product Design','Publishing','Social Media','Software Development','Other'],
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
    </div>
  );
}
