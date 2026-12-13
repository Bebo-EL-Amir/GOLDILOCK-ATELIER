import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { IoIosChatboxes } from 'react-icons/io';
import { FaImage, FaSignOutAlt, FaTimes, FaUserCircle } from 'react-icons/fa';
import { FaListUl } from 'react-icons/fa6';
import { useAuth } from '../../context/AuthContext';
import { getUnreadSummary, subscribeToChatUpdates } from '../../services/chatService';
import toast from 'react-hot-toast';

// One source of truth for the desktop nav and the left drawer.
const NAV_LINKS = [
  { to: '/', label: 'Gallery', end: true },
  { to: '/project', label: 'Project' },
  { to: '/portfolio', label: 'Portfolio' },
  { to: '/findAnArtist', label: 'Find an Artist' },
  { to: '/postAJob', label: 'Post a Job' },
];

export default function NavBar() {
  const { user, allUsers, logout } = useAuth();
  const navigate = useNavigate();
  const [, setUnreadVersion] = useState(0);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const profileRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Re-render the badge whenever a message or a read state changes
  useEffect(() => {
    if (!user?.email) return;

    const refreshUnread = () => setUnreadVersion((version) => version + 1);
    const unsubscribe = subscribeToChatUpdates(refreshUnread);
    window.addEventListener('focus', refreshUnread);

    return () => {
      unsubscribe();
      window.removeEventListener('focus', refreshUnread);
    };
  }, [user?.email]);

  const unreadChats = user?.email
    ? getUnreadSummary(
        user.email,
        (allUsers || [])
          .filter((u) => u.email.toLowerCase() !== user.email.toLowerCase())
          .map((u) => u.email)
      ).chats
    : 0;

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `hover:bg-second/50 hover:rounded-md hover:scale-105 transition-all duration-300 px-3 py-1 text-[#424141] font-medium flex items-center gap-1.5 text-sm md:text-base ${
      isActive ? 'bg-second/50 rounded-md font-semibold' : ''
    }`;

  const drawerLinkClass = ({ isActive }) =>
    `block rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
      isActive ? 'bg-primare/20 text-primare font-semibold' : 'text-slate-200 hover:bg-white/10'
    }`;

  return (
    <div className="w-full h-screen max-h-screen !h-dvh !max-h-dvh flex flex-col bg-[#2e353c] text-[#424141] overflow-hidden">
      <header className="w-full h-[64px] sm:h-[68px] flex-shrink-0 flex gap-2 sm:gap-4 justify-between items-center bg-gradient-to-r from-primare to-second p-2.5 px-3 sm:px-6 text-[18px] shadow-lg z-40">
        <div className="flex items-center gap-3 sm:gap-6 min-w-0">
          {/* Mobile & Tablet Menu Icon */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="lg:hidden p-2 rounded-lg text-[#2c3e50] hover:bg-second/40 transition-colors cursor-pointer"
          >
            <FaListUl className="text-xl" />
          </button>

          <Link to="/" className="flex items-center gap-2 hover:opacity-90 transition-opacity flex-shrink-0">
            <svg
              className="text-[#3fa3dd] w-7 h-7 sm:w-8 sm:h-8 drop-shadow"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 40 40"
              height="36"
              width="36"
            >
              <path
                d="m28.21 0.002054c-0.5 0.01039-1.006 0.05246-1.517 0.1252-2.411 0.3395-4.533 1.358-6.196 3.201-1.567 1.746-2.363 3.832-2.508 6.184-0.0969 1.689 0.1114 3.29 0.7141 4.776-3.107-3e-3 -6.214-0.02078-9.321 2e-3 -0.5304 0-0.6509-0.1699-0.6509-0.6792v-12.25c0-0.485-0.2333-0.7276-0.6994-0.7276-1.688 0-3.399 0.04846-5.111 0-0.5786-0.02428-0.6994 0.1697-0.6994 0.7032v9.216h0.0241v9.216c0 0.7276 0.0242 0.7276 0.7234 0.7276h3.989c-1.364 0.601-2.573 1.487-3.57 2.748-1.832 2.328-2.387 5.044-2.049 7.955 0.651 5.36 5.087 9.095 10.41 8.779 2.314-0.1455 4.436-0.8004 6.196-2.401 0.641-0.5935 1.165-1.233 1.599-1.907 0.4267 0.6171 0.937 1.187 1.541 1.7 2.628 2.255 5.666 3.007 9.041 2.425 8.294-1.407 10.37-10.31 6.847-15.79v0.02408c-1.376-2.142-3.242-3.397-5.422-4.029 2.045-0.5895 3.803-1.676 5.142-3.459 1.832-2.474 2.387-5.263 1.856-8.27l0.0244 0.02438c-0.4822-2.789-1.857-5.02-4.243-6.572-1.9-1.222-3.959-1.771-6.126-1.726zm-0.1281 5.938c0.5581 0.00799 1.128 0.1355 1.698 0.3719 1.519 0.6063 2.266 1.867 2.483 3.468 0.024 0.2425 0.0243 0.4607 0.0484 0.7032 0 2.158-1.157 3.832-2.99 4.341h0.0241c-2.748 0.7518-5.256-1.14-5.377-4.026-0.0482-1.504 0.3137-2.838 1.471-3.856 0.8137-0.6972 1.712-1.016 2.642-1.002zm-7.85 10.89c1.318 1.595 2.928 2.599 4.757 3.142-2.087 0.6051-3.866 1.751-5.224 3.604-0.064 0.08863-0.1231 0.1786-0.1838 0.2682-0.8976-1.469-2.088-2.625-3.626-3.38 1.186-5e-3 2.372-0.01089 3.554-0.01089 0.6992 0 0.7231-0.02428 0.7231-0.7276zm-8.644 7.981c1.546-0.02398 2.653 0.786 3.422 2.15 0.1688 0.291 0.2892 0.2423 0.5062 0.1212 1.059-0.5609 2.131-1.122 3.197-1.682-0.3527 0.7921-0.5919 1.614-0.7309 2.459h-6.468c-0.3134 0-0.4341 0.09683-0.4341 0.4362v4.341c0 0.3637 0.1205 0.4606 0.4822 0.4606h3.423c2e-3 0.1598-0.0808 0.2495-0.1681 0.3154-1.35 1.334-3.641 1.649-5.304 0.7276-2.098-1.14-3.014-3.905-2.098-6.33 0.6751-1.77 1.929-2.813 3.857-2.983 0.107-9e-3 0.2122-0.01459 0.3153-0.01619zm16.42 0.6445c2.274-0.03777 4.233 1.809 4.177 4.5 0 1.989-0.9644 3.565-2.556 4.22-2.772 1.116-5.666-0.8004-5.786-3.856-0.0723-1.867 0.4823-3.492 2.218-4.365 0.6487-0.3289 1.31-0.4875 1.947-0.4981z"
                fill="currentColor"
              />
            </svg>
            <span className="font-bold text-base sm:text-xl text-[#424141] tracking-wide whitespace-nowrap">
             <span className="text-[#38A1C7]">Art</span><span className='text-[#424141]'>moonbites</span>
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1.5 lg:gap-2">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                end={link.end}
                className={navLinkClass}
                to={link.to}
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink
              className={({ isActive }) =>
                `relative p-2 rounded-lg transition-all duration-300 flex items-center justify-center hover:scale-110 ${
                  isActive ? 'bg-second/70 shadow-sm text-[#1e293b]' : 'text-[#39444d] hover:bg-second/40'
                }`
              }
              to="/ChatPage"
              title="Open Chat"
            >
              <IoIosChatboxes className="text-2xl text-[#2c3e50] hover:text-[#1288e2] transition-colors" />
              {unreadChats > 0 && (
                <span
                  className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 bg-[#FFD700] text-[#2e353c] text-[10px] font-bold leading-none rounded-full border border-white flex items-center justify-center shadow"
                  title={`${unreadChats} unread ${unreadChats === 1 ? 'chat' : 'chats'}`}
                >
                  {unreadChats > 9 ? '9+' : unreadChats}
                </span>
              )}
            </NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          <input
            className="hidden lg:block bg-primare/50 border border-primare/70 placeholder-[#424141]/70 text-[#424141] rounded-lg px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-[#FFD700] w-36 xl:w-48"
            type="search"
            placeholder="Search..."
          />

          {user ? (
            <div ref={profileRef} className="relative">
              {/* Profile trigger button */}
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                className="flex items-center gap-1.5 sm:gap-2 bg-black/10 backdrop-blur-sm px-2 sm:px-3 py-1 rounded-xl border border-black/10 hover:bg-black/20 transition-colors"
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 overflow-hidden rounded-full bg-gradient-to-tr from-[#38A1C7] to-[#1288e2] flex items-center justify-center text-white font-bold text-xs sm:text-sm shadow flex-shrink-0">
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    user.name ? user.name.charAt(0).toUpperCase() : <FaUserCircle />
                  )}
                </div>
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-xs font-bold text-slate-900 leading-tight truncate max-w-[85px] md:max-w-[120px]">
                    {user.name}
                  </span>
                  <span className="text-[10px] text-slate-700 leading-none truncate max-w-[85px] md:max-w-[120px]">
                    {user.email}
                  </span>
                </div>
                <svg className={`w-3 h-3 text-slate-700 transition-transform duration-200 ${profileOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Dropdown */}
              {profileOpen && (
                <div className="absolute right-0 top-full mt-2 w-48 rounded-xl border border-black/10 bg-[#eaf1f7] shadow-xl z-50 overflow-hidden">
                  {/* User info header */}
                  <div className="px-4 py-3 border-b border-black/10 bg-black/5">
                    <p className="text-xs font-bold text-slate-800 truncate">{user.name}</p>
                    <p className="text-[10px] text-slate-500 truncate">{user.email}</p>
                  </div>

                  {/* My profile */}
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate(`/user/${encodeURIComponent(user.email.toLowerCase())}`);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-[#1288e2]/10 hover:text-[#1288e2] transition-colors font-medium"
                  >
                    <FaUserCircle className="text-base text-[#1288e2]" />
                    My Profile
                  </button>

                  {/* Add Art button */}
                  <button
                    type="button"
                    onClick={() => { setProfileOpen(false); navigate('/addItme'); }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-[#1288e2]/10 hover:text-[#1288e2] transition-colors font-medium"
                  >
                    <FaImage className="text-base text-[#1288e2]" />
                    Add Artwork
                  </button>

                  {/* Divider */}
                  <div className="border-t border-black/10" />

                  {/* Logout */}
                  <button
                    type="button"
                    onClick={() => { setProfileOpen(false); handleLogout(); }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-rose-500/10 hover:text-rose-600 transition-colors"
                  >
                    <FaSignOutAlt className="text-base" />
                    Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <NavLink className={navLinkClass} to="/login">
                <div>Login</div>
              </NavLink>
              <NavLink
                to="/register"
                className="hover:bg-primare/70 border border-primare text-slate-900 font-bold px-3 sm:px-4 py-1 sm:py-1.5 rounded-lg text-xs sm:text-sm shadow hover:scale-105 transition-all duration-300 whitespace-nowrap"
              >
                Register
              </NavLink>
            </div>
          )}
        </div>
      </header>

      {/* Mobile & Tablet Left Slide-Out Menu */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-300 ${
          mobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Backdrop */}
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />

        {/* Left Drawer */}
        <aside
          className={`relative z-10 flex h-full w-64 max-w-[85vw] flex-col bg-[#232930] text-slate-100 shadow-2xl transition-transform duration-300 ease-out ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
            <span className="font-bold text-base tracking-wide text-primare">
              Artmoonbites
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close menu"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
            >
              <FaTimes />
            </button>
          </div>

          <div className="px-3 pt-3">
            <input
              type="search"
              placeholder="Search..."
              className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-[#38A1C7]"
            />
          </div>

          <nav className="flex flex-col gap-1.5 p-3">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={() => setMobileMenuOpen(false)}
                className={drawerLinkClass}
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink
              to="/ChatPage"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${drawerLinkClass({ isActive })}`
              }
            >
              <span className="flex items-center gap-2">
                <IoIosChatboxes className="text-lg" />
                Chat
              </span>
              {unreadChats > 0 && (
                <span className="min-w-[20px] h-[20px] px-1.5 bg-[#FFD700] text-[#2e353c] text-[11px] font-bold rounded-full flex items-center justify-center">
                  {unreadChats > 9 ? '9+' : unreadChats}
                </span>
              )}
            </NavLink>
          </nav>

          {/* Account actions — same as the desktop profile dropdown */}
          <div className="mt-auto border-t border-white/10 p-3">
            {user ? (
              <>
                <button type="button" onClick={() => { setMobileMenuOpen(false); navigate(`/user/${encodeURIComponent(user.email.toLowerCase())}`); }} className="flex w-full items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10">
                  <FaUserCircle className="text-base text-[#38A1C7]" /> My Profile
                </button>
                <button type="button" onClick={() => { setMobileMenuOpen(false); navigate('/addItme'); }} className="flex w-full items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10">
                  <FaImage className="text-base text-[#38A1C7]" /> Add Artwork
                </button>
                <button type="button" onClick={() => { setMobileMenuOpen(false); handleLogout(); }} className="flex w-full items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-rose-500/15 hover:text-rose-300">
                  <FaSignOutAlt className="text-base" /> Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" onClick={() => setMobileMenuOpen(false)} className={drawerLinkClass}>Login</NavLink>
                <NavLink to="/register" onClick={() => setMobileMenuOpen(false)} className={drawerLinkClass}>Register</NavLink>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Outlet renders child routes like Home, JobListing, ChatPage, etc. */}
      <main className="flex-1 w-full min-h-0 overflow-y-auto flex flex-col">
        <Outlet />
      </main>
    </div>
  );
}
