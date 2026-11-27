import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  getMessagesBetween,
  sendRealMessage,
  clearChatBetween,
  subscribeToChatUpdates,
  getLastContactEmail,
  setLastContactEmail,
  getUnreadCount,
  markConversationRead,
  getFriends,
  getFriendStatus,
  getIncomingFriendRequests,
  sendFriendRequest,
  respondToFriendRequest,
} from '../../services/chatService';
import {
  FaPaperPlane,
  FaSearch,
  FaPaperclip,
  FaSmile,
  FaCheckDouble,
  FaArrowLeft,
  FaTrashAlt,
  FaSignInAlt,
  FaUserCircle,
  FaExchangeAlt,
  FaTimes,
  FaUserPlus,
  FaCheck,
  FaClock,
} from 'react-icons/fa';
import { IoIosChatboxes } from 'react-icons/io';
import toast from 'react-hot-toast';

export default function ChatPage() {
  const { user, allUsers, switchUser } = useAuth();

  const [selections, setSelections] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [inputMessage, setInputMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [showSwitchModal, setShowSwitchModal] = useState(false);
  const [showAddFriendModal, setShowAddFriendModal] = useState(false);
  const [friendSearchQuery, setFriendSearchQuery] = useState('');
  const [isDesktopView, setIsDesktopView] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches
  );
  const [, setRefreshTick] = useState(0);

  const messagesEndRef = useRef(null);

  // Keep track of whether the conversation pane is actually visible. On mobile
  // it is hidden until the user taps a contact, so we must not mark a chat as
  // read while it is still behind the contacts list.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const handleChange = (event) => setIsDesktopView(event.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', handleChange);
    } else {
      mq.addListener(handleChange);
    }
    return () => {
      if (mq.removeEventListener) {
        mq.removeEventListener('change', handleChange);
      } else {
        mq.removeListener(handleChange);
      }
    };
  }, []);

  // Contacts are friends only: another user appears here after they accept the
  // friend request you sent (or after you accept theirs).
  const friendEmails = getFriends(user?.email);
  const contacts = (allUsers || []).filter(
    (u) =>
      u.email.toLowerCase() !== user?.email?.toLowerCase() &&
      friendEmails.includes(u.email.toLowerCase())
  );

  // The open conversation is remembered per account. Deriving it during render
  // means switching users and switching back reopens the same chat immediately
  // instead of jumping to the first contact and looking like messages vanished.
  const currentUserEmail = (user?.email || '').toLowerCase();
  const selectedContactEmail =
    selections[currentUserEmail] || getLastContactEmail(currentUserEmail);
  const selectedContact =
    contacts.find((c) => c.email.toLowerCase() === selectedContactEmail.toLowerCase()) ||
    contacts[0] ||
    null;

  // Load real messages for current conversation and subscribe to live cross-tab updates
  const userEmail = user?.email;
  const contactEmail = selectedContact?.email;
  useEffect(() => {
    if (!userEmail) return;

    // Load initial messages between the two users
    const reloadMessages = () => {
      setMessages(contactEmail ? getMessagesBetween(userEmail, contactEmail) : []);
    };
    reloadMessages();

    // Subscribe to real-time updates (messages, read state, friend requests)
    const unsubscribe = subscribeToChatUpdates(() => {
      reloadMessages();
      setRefreshTick((t) => t + 1);
    });

    // Also refresh when returning to this tab, in case an update was missed
    const handleFocus = () => {
      reloadMessages();
      setRefreshTick((t) => t + 1);
    };
    const handleVisibility = () => {
      if (!document.hidden) {
        reloadMessages();
        setRefreshTick((t) => t + 1);
      }
    };
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      unsubscribe();
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [userEmail, contactEmail]);

  // While a conversation is open and visible, everything in it counts as read.
  // This is what clears the persistent unread highlight once the user opens it.
  useEffect(() => {
    if (!userEmail || !contactEmail) return;
    if (!isDesktopView && !mobileShowChat) return;
    if (document.hidden) return;

    const conversation = getMessagesBetween(userEmail, contactEmail);
    const latest = conversation[conversation.length - 1];
    if (!latest) return;

    // This also notifies subscribers (including this page), which re-renders
    // the unread badges right away.
    markConversationRead(userEmail, contactEmail, latest.timestamp);
  }, [userEmail, contactEmail, messages, isDesktopView, mobileShowChat]);

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Handle sending a real message
  const handleSendMessage = (e) => {
    e?.preventDefault();
    if (!inputMessage.trim() || !user || !selectedContact) return;

    // Send real message between users (NO computer auto-reply!)
    const sentMsg = sendRealMessage(user, selectedContact.email, inputMessage);
    if (sentMsg) {
      // Instantly update conversation
      setMessages(getMessagesBetween(user.email, selectedContact.email));
      setInputMessage('');
      setRefreshTick((t) => t + 1);
    }
  };

  // Clear chat between current pair of users
  const handleClearChat = () => {
    if (!selectedContact) return;
    if (window.confirm(`Clear chat history with ${selectedContact.name}?`)) {
      clearChatBetween(user.email, selectedContact.email);
      setMessages([]);
      setRefreshTick((t) => t + 1);
      toast.success('Chat history cleared');
    }
  };

  // Open a conversation and mark everything in it as read right away
  const handleOpenConversation = (contact) => {
    if (!user || !contact) return;

    setSelections((prev) => ({ ...prev, [currentUserEmail]: contact.email }));
    setLastContactEmail(currentUserEmail, contact.email);
    setMobileShowChat(true);

    const conversation = getMessagesBetween(user.email, contact.email);
    const latest = conversation[conversation.length - 1];
    if (latest) {
      markConversationRead(user.email, contact.email, latest.timestamp);
    }
  };

  // Send a friend request to another registered user
  const handleSendFriendRequest = (targetUser) => {
    if (!user || !targetUser) return;

    const result = sendFriendRequest(user, targetUser.email);

    if (result.ok) {
      toast.success(`Friend request sent to ${targetUser.name}`);
      return;
    }

    if (result.reason === 'already-sent') {
      toast('You already sent this user a friend request', { icon: '⏳' });
    } else if (result.reason === 'incoming-pending') {
      toast('This user already sent you a request — accept it instead', { icon: 'ℹ️' });
    } else if (result.reason === 'already-friends') {
      toast('You are already friends', { icon: '✅' });
    } else {
      toast.error('Could not send the friend request');
    }
  };

  // Accept or reject an incoming friend request
  const handleRespondToRequest = (request, response) => {
    if (!user || !request) return;

    if (!respondToFriendRequest(request.id, user.email, response)) {
      toast.error('Could not update the friend request');
      return;
    }

    if (response === 'accepted') {
      toast.success(`${request.fromName} is now your friend`);
    } else {
      toast('Friend request rejected');
    }
  };

  const openAddFriendModal = () => {
    setFriendSearchQuery('');
    setShowAddFriendModal(true);
  };

  const closeAddFriendModal = () => {
    setShowAddFriendModal(false);
    setFriendSearchQuery('');
  };

  // Pending incoming friend requests sent by other users
  const incomingRequests = user?.email ? getIncomingFriendRequests(user.email) : [];

  // Other registered users available in the Add Friend search modal
  const discoverableUsers = (allUsers || []).filter(
    (u) => u.email.toLowerCase() !== currentUserEmail
  );
  const normalizedFriendQuery = friendSearchQuery.trim().toLowerCase();
  const filteredAddUsers = discoverableUsers.filter((u) => {
    if (!normalizedFriendQuery) return true;
    return (
      (u.name || '').toLowerCase().includes(normalizedFriendQuery) ||
      (u.email || '').toLowerCase().includes(normalizedFriendQuery) ||
      (u.role || '').toLowerCase().includes(normalizedFriendQuery)
    );
  });

  // Filter contacts by search query
  const filteredContacts = contacts.filter((c) =>
    (c.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.role || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Close open modals on Escape for keyboard/desktop accessibility
  useEffect(() => {
    if (!showAddFriendModal && !showSwitchModal) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowAddFriendModal(false);
        setFriendSearchQuery('');
        setShowSwitchModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showAddFriendModal, showSwitchModal]);

  // If user is not logged in: show responsive branded sign-in prompt
  if (!user) {
    return (
      <div className="relative w-full flex-1 min-h-0 flex items-center justify-center bg-[#2e353c] text-white Arial p-3 sm:p-6 overflow-y-auto overflow-x-hidden">
        {/* Ambient background glows */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 sm:w-96 h-64 sm:h-96 bg-[#313e49]/20 rounded-full blur-3xl pointer-events-none animate-pulse" />

        {/* Login Request Card */}
        <div className="relative z-10 w-full max-w-sm sm:max-w-md my-auto">
          <div className="relative backdrop-blur-2xl bg-div/80 border border-div/70 shadow-2xl rounded-2xl sm:rounded-3xl p-5 sm:p-8 sm:py-10 text-center transition-all duration-300 hover:border-div/80">
            {/* Top Brand Header */}
            <div className="inline-flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-tr from-[#38A1C7] to-[#1288e2] border-2 border-[#FFD700] shadow-lg shadow-primare/20 mb-3">
              <IoIosChatboxes className="text-white text-xl sm:text-2xl" />
            </div>

            <h1 className="text-[22px] sm:text-3xl font-bold tracking-tight text-white">
              <span className="block">GOLDILOCK</span>
              <span className="text-[#38A1C7] block">ATELIER CHAT</span>
            </h1>
            <p className="text-xs sm:text-sm text-white mt-1.5 mb-5 sm:mb-6">
              Sign in to start chatting in real-time with artists and collaborators
            </p>

            {/* Action Buttons */}
            <div className="space-y-3">
              <Link
                to="/login"
                state={{ from: '/ChatPage' }}
                className="w-full relative flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-div font-semibold text-sm sm:text-base bg-second hover:opacity-95 transition-all duration-200 cursor-pointer active:scale-[0.99] border border-primare shadow-lg"
              >
                <FaSignInAlt className="text-sm" />
                <span>Sign In with Account</span>
              </Link>
            </div>

            {/* Footer */}
            <div className="mt-6 sm:mt-8 text-center pt-4 sm:pt-6 border-t border-second">
              <p className="text-xs sm:text-sm text-second">
                Don&apos;t have an account yet?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-primare hover:text-primare hover:underline transition-colors"
                >
                  Create an account
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // If user is logged in: show the REAL live chat interface
  // Unread counters for the Contacts header and each contact row
  const unreadByContact = {};
  let unreadChats = 0;
  let unreadMessages = 0;
  contacts.forEach((contact) => {
    const count = getUnreadCount(user.email, contact.email);
    unreadByContact[contact.email.toLowerCase()] = count;
    if (count > 0) {
      unreadChats += 1;
      unreadMessages += count;
    }
  });

  return (
    <div className=" w-full flex-1 min-h-0 flex flex-col bg-[#2e353c] text-white Arial px-1.5 sm:px-3 md:px-4 pt-1.5 sm:pt-3.5 pb-[calc(0.375rem_+_env(safe-area-inset-bottom))] sm:pb-3 overflow-hidden">
      {/* Decorative ambient background glows */}
      <div className="absolute -top-40 -left-40 w-96  bg-[#313e49]/15 rounded-full blur-3xl pointer-events-none animate-pulse" />
      <div
        className="absolute -bottom-40 -right-40 w-96  bg-[#313e49]/20 rounded-full blur-3xl pointer-events-none animate-pulse"
        style={{ animationDelay: '1s' }}
      />

      {/* Main Unified Chat Container */}
      <div className="relative z-10 w-full max-w-[1600px] mx-auto flex-1 min-h-0 backdrop-blur-2xl bg-div/80 border border-div/70 shadow-2xl rounded-2xl sm:rounded-3xl overflow-hidden flex flex-col md:flex-row">
        
        {/* Sidebar: Real Registered Users & Conversations List */}
        <div
          className={`w-full md:w-72 lg:w-80 xl:w-96 border-b md:border-b-0 md:border-r border-second/20 flex flex-col bg-div/90 flex-1 md:flex-initial h-full min-h-0 ${
            mobileShowChat ? 'hidden md:flex' : 'flex'
          }`}
        >
          {/* User Account Section (Top of sidebar with quick account switcher) */}
          <div className="p-2.5 sm:p-3 border-b border-second/20 bg-div/60 flex items-center justify-between gap-2.5 flex-shrink-0">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="relative flex-shrink-0">
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-[#38A1C7] to-[#1288e2] border-2 border-[#FFD700] flex items-center justify-center text-white font-bold text-xs sm:text-sm shadow">
                  {user.name ? user.name.charAt(0).toUpperCase() : <FaUserCircle />}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-[#FFD700] rounded-full border border-div" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-xs sm:text-sm font-bold text-white tracking-wide truncate">
                    {user.name}
                  </span>
                  <span className="text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded-full font-medium whitespace-nowrap flex-shrink-0">
                    Online
                  </span>
                </div>
                <p className="text-[10px] sm:text-[11px] text-second/80 truncate leading-tight">
                  {user.email}
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowSwitchModal(true)}
              className="inline-flex items-center gap-1 text-primare hover:text-primare/80 text-[11px] font-semibold underline transition-colors whitespace-nowrap flex-shrink-0 cursor-pointer px-2 py-1.5 min-h-[32px] rounded-lg hover:bg-div/80 touch-manipulation"
              title="Switch user account to test real chat"
            >
              <FaExchangeAlt className="text-[10px]" />
              <span>Switch</span>
            </button>
          </div>

          {/* Sidebar Search & Users Count */}
          <div className="p-2.5 sm:p-3 border-b border-second/20 space-y-2 flex-shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <IoIosChatboxes className="text-[#38A1C7] text-lg flex-shrink-0" />
                <h3 className="font-bold text-white text-xs sm:text-sm tracking-wide truncate">Contacts</h3>
                {unreadChats > 0 && (
                  <span
                    title={`${unreadChats} unread ${unreadChats === 1 ? 'chat' : 'chats'} · ${unreadMessages} unread ${unreadMessages === 1 ? 'message' : 'messages'}`}
                    aria-label={`${unreadChats} unread ${unreadChats === 1 ? 'chat' : 'chats'}`}
                    className="inline-flex items-center gap-1 text-[10px] font-bold leading-none px-1.5 py-1 rounded-lg bg-[#FFD700] text-[#2e353c] ring-2 ring-[#FFD700]/30 shadow-md shadow-black/20 flex-shrink-0"
                  >
                    <IoIosChatboxes className="text-[11px]" />
                    <span>{unreadChats > 99 ? '99+' : unreadChats}</span>
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={openAddFriendModal}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#38A1C7]/20 hover:bg-[#38A1C7]/35 text-second border border-[#38A1C7]/50 transition-all cursor-pointer active:scale-95 whitespace-nowrap touch-manipulation"
                  title="Search and add users"
                >
                  <FaUserPlus className="text-[10px] text-[#38A1C7]" />
                  <span className="md:hidden lg:inline">Add Friend</span>
                  <span className="hidden md:inline lg:hidden">Add</span>
                </button>
                <span className="text-[10px] text-second font-medium bg-div/60 border border-second/30 px-2 py-0.5 rounded-lg inline-block md:hidden lg:inline-block flex-shrink-0 whitespace-nowrap">
                  {contacts.length} {contacts.length === 1 ? 'Friend' : 'Friends'}
                </span>
              </div>
            </div>

            {/* Search input */}
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-second/70 text-xs pointer-events-none" />
              <input
                type="text"
                placeholder="Search your friends..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 sm:pl-9 pr-8 py-2 sm:py-1.5 rounded-xl bg-div/60 border border-second text-white placeholder-second/50 text-base sm:text-xs leading-tight focus:outline-none focus:ring-2 focus:ring-[#38A1C7]/50 focus:border-[#38A1C7] transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-second/70 hover:text-white p-1 cursor-pointer"
                  aria-label="Clear search"
                  title="Clear search"
                >
                  <FaTimes className="text-xs" />
                </button>
              )}
            </div>
          </div>

          {/* Incoming Friend Requests (Visible to receiver to Accept or Reject) */}
          {incomingRequests.length > 0 && (
            <div className="border-b border-second/20 bg-[#313e49]/60 p-2.5 sm:p-3 space-y-2 flex-shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <FaUserPlus className="text-[#FFD700] text-xs" />
                  <h4 className="text-[11px] sm:text-xs font-bold text-white tracking-wide uppercase">
                    Friend Requests
                  </h4>
                </div>
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#FFD700] text-[#2e353c] text-[10px] font-bold flex items-center justify-center">
                  {incomingRequests.length}
                </span>
              </div>

              <div className="max-h-36 sm:max-h-44 overflow-y-auto space-y-2 pr-0.5">
                {incomingRequests.map((req) => {
                  const senderProfile = (allUsers || []).find(
                    (u) => u.email.toLowerCase() === req.fromEmail.toLowerCase()
                  );
                  const senderName = senderProfile?.name || req.fromName || req.fromEmail;
                  const senderAvatar = senderProfile?.avatar || req.fromAvatar;

                  return (
                    <div
                      key={req.id}
                      className="p-2 rounded-xl bg-div/85 border border-[#FFD700]/35 flex flex-col sm:flex-row md:flex-col xl:flex-row sm:items-center md:items-stretch xl:items-center justify-between gap-2 shadow-sm"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        {senderAvatar ? (
                          <img
                            src={senderAvatar}
                            alt={senderName}
                            className="w-8 h-8 rounded-lg object-cover border border-second/40 flex-shrink-0"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-[#38A1C7]/30 border border-second/40 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
                            {senderName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-white truncate">{senderName}</p>
                          <p className="text-[10px] text-second/75 truncate">
                            Sent you an add request
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => handleRespondToRequest(req, 'accepted')}
                          className="flex-1 sm:flex-initial md:flex-1 xl:flex-initial inline-flex items-center justify-center gap-1 px-2.5 py-1.5 sm:py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 border border-emerald-500/40 text-[10px] font-semibold transition-all cursor-pointer touch-manipulation"
                          title="Accept friend request"
                        >
                          <FaCheck className="text-[9px]" />
                          <span>Accept</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRespondToRequest(req, 'rejected')}
                          className="flex-1 sm:flex-initial md:flex-1 xl:flex-initial inline-flex items-center justify-center gap-1 px-2.5 py-1.5 sm:py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 border border-rose-500/35 text-[10px] font-semibold transition-all cursor-pointer touch-manipulation"
                          title="Reject friend request"
                        >
                          <FaTimes className="text-[9px]" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Real Contacts List */}
          <div className="flex-1 overflow-y-auto overscroll-contain divide-y divide-second/10 min-h-0">
            {filteredContacts.length === 0 ? (
              <div className="min-h-full flex flex-col items-center justify-center p-6 text-center text-xs text-second/70 space-y-3">
                {contacts.length === 0 ? (
                  <>
                    <p className="text-white/90 font-medium">No friends added yet.</p>
                    <p className="text-[11px] text-slate-400">
                      Search for users and send a friend request to start chatting!
                    </p>
                    <button
                      type="button"
                      onClick={openAddFriendModal}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#38A1C7]/25 hover:bg-[#38A1C7]/40 text-second border border-[#38A1C7]/60 text-xs font-semibold transition-all cursor-pointer"
                    >
                      <FaUserPlus className="text-[#38A1C7]" />
                      <span>Find & Add Users</span>
                    </button>
                  </>
                ) : (
                  <p>No friends match your search.</p>
                )}
              </div>
            ) : (
              filteredContacts.map((contact) => {
                // Get the actual real messages exchanged between user and this contact
                const conversationMsgs = getMessagesBetween(user.email, contact.email);
                const lastMsg = conversationMsgs[conversationMsgs.length - 1];
                const isSelected = selectedContact && contact.email.toLowerCase() === selectedContact.email.toLowerCase();
                const unreadCount = unreadByContact[contact.email.toLowerCase()] || 0;
                const hasUnread = unreadCount > 0;

                return (
                  <button
                    key={contact.email}
                    onClick={() => handleOpenConversation(contact)}
                    aria-label={`${contact.name}${hasUnread ? `, ${unreadCount} unread ${unreadCount === 1 ? 'message' : 'messages'}` : ''}`}
                    className={`w-full text-left p-2.5 sm:p-3 transition-all flex items-center gap-2.5 sm:gap-3 cursor-pointer active:scale-[0.99] touch-manipulation ${
                      isSelected
                        ? 'bg-gradient-to-r from-primare/25 to-second/20 border-l-4 border-primare shadow-sm'
                        : hasUnread
                          ? 'bg-div/70 border-l-4 border-[#FFD700] shadow-[inset_0_0_24px_rgba(56,161,199,0.08)] hover:bg-div/80'
                          : 'hover:bg-div/60'
                    }`}
                  >
                    <div className="relative flex-shrink-0">
                      <img
                        src={contact.avatar}
                        alt={contact.name}
                        className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl object-cover border-2 border-second/40 shadow-sm"
                      />
                      <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 sm:w-3 sm:h-3 bg-[#FFD700] rounded-full border border-div" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <h4 className={`text-xs sm:text-sm truncate ${hasUnread ? 'font-bold text-white' : 'font-semibold text-white'}`}>
                          {contact.name}
                        </h4>
                        <div className="flex items-center gap-1.5 flex-shrink-0 ml-1">
                          <span className="text-[9px] sm:text-[10px] text-second/70">
                            {lastMsg?.time || ''}
                          </span>
                          {hasUnread && (
                            <span
                              className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#FFD700] text-[#2e353c] text-[10px] font-bold leading-none flex items-center justify-center shadow-md shadow-black/20"
                              title={`${unreadCount} unread ${unreadCount === 1 ? 'message' : 'messages'}`}
                            >
                              {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] sm:text-xs text-[#38A1C7] font-medium truncate mb-0.5">
                        {contact.role || contact.email}
                      </p>
                      <p className={`text-[11px] sm:text-xs truncate ${hasUnread ? 'text-white font-semibold' : 'text-second/80'}`}>
                        {lastMsg ? (
                          lastMsg.senderEmail === user.email.toLowerCase() ? (
                            <span className="text-primare font-medium">You: {lastMsg.text}</span>
                          ) : (
                            <span>{lastMsg.text}</span>
                          )
                        ) : (
                          <span className="text-slate-400 italic font-normal">No messages yet</span>
                        )}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Conversation Window (Real user messages only) */}
        <div
          className={`flex-1 flex flex-col bg-[#2e353c]/70 h-full min-h-0 min-w-0 ${
            !mobileShowChat ? 'hidden md:flex' : 'flex'
          }`}
        >
          {selectedContact ? (
            <>
              {/* Conversation Header */}
              <div className="px-2.5 py-2 sm:p-3.5 border-b border-second/20 flex items-center justify-between gap-2 bg-div/70 backdrop-blur-md flex-shrink-0">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                  <button
                    onClick={() => setMobileShowChat(false)}
                    className="md:hidden inline-flex items-center justify-center gap-1 min-w-[36px] min-h-[36px] px-2 py-1.5 rounded-xl text-second hover:text-white hover:bg-div/60 transition-colors flex-shrink-0 touch-manipulation cursor-pointer"
                    title="Back to contacts"
                    aria-label="Back to contacts"
                  >
                    <FaArrowLeft className="text-sm" />
                    <span className="hidden sm:inline text-xs">Contacts</span>
                  </button>

                  <div className="relative flex-shrink-0">
                    <img
                      src={selectedContact.avatar}
                      alt={selectedContact.name}
                      className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl object-cover border-2 border-[#FFD700] shadow-sm"
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 sm:w-2.5 sm:h-2.5 bg-[#FFD700] rounded-full border border-div" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-white text-xs sm:text-sm md:text-base leading-tight truncate">
                      {selectedContact.name}
                    </h3>
                    <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-second/80 min-w-0">
                      <span className="text-[#38A1C7] font-medium truncate">
                        {selectedContact.role || selectedContact.email}
                      </span>
                      {selectedContact.role && (
                        <>
                          <span className="hidden sm:inline flex-shrink-0">•</span>
                          <span className="hidden sm:inline text-second/70 truncate min-w-0">
                            {selectedContact.email}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                  <button
                    onClick={handleClearChat}
                    className="min-w-[36px] min-h-[36px] p-2 rounded-xl text-second/70 hover:text-rose-400 hover:bg-div/60 border border-transparent hover:border-second/30 transition-all cursor-pointer touch-manipulation flex items-center justify-center"
                    title="Clear conversation"
                    aria-label="Clear conversation"
                  >
                    <FaTrashAlt className="text-xs sm:text-sm" />
                  </button>
                </div>
              </div>

              {/* Messages Scroll Area */}
              <div className="flex-1 overflow-y-auto overscroll-contain p-2.5 sm:p-4 space-y-3 sm:space-y-4 min-h-0">
                <div className="text-center my-1">
                  <span className="inline-block text-[10px] sm:text-[11px] bg-div/80 text-second border border-second/30 px-3 py-1 sm:px-4 rounded-full shadow-sm max-w-full sm:max-w-[90%] truncate">
                    Real live conversation between {user.name} and {selectedContact.name}
                  </span>
                </div>

                {messages.length === 0 ? (
                  <div className="min-h-full flex flex-col items-center justify-center text-center p-6 text-slate-300">
                    <div className="w-12 h-12 rounded-2xl bg-div/60 border border-second/30 flex items-center justify-center text-[#38A1C7] text-2xl mb-3">
                      <IoIosChatboxes />
                    </div>
                    <h4 className="font-semibold text-white text-sm mb-1">
                      No messages yet with {selectedContact.name}
                    </h4>
                    <p className="text-xs text-second/70 max-w-xs">
                      Send a message to start this conversation! Only messages from you and {selectedContact.name} will appear here.
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMe = msg.senderEmail === user.email.toLowerCase();

                    return (
                      <div
                        key={msg.id}
                        className={`flex items-end gap-1.5 sm:gap-2.5 ${isMe ? 'justify-end' : 'justify-start'}`}
                      >
                        {!isMe && (
                          <img
                            src={selectedContact.avatar}
                            alt={selectedContact.name}
                            className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl object-cover mb-0.5 border border-second/40 flex-shrink-0"
                          />
                        )}

                        <div
                          className={`min-w-0 max-w-[85%] sm:max-w-[75%] md:max-w-md lg:max-w-lg xl:max-w-xl rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5 shadow-md text-xs sm:text-sm [overflow-wrap:anywhere] overflow-hidden ${
                            isMe
                              ? 'bg-gradient-to-r from-primare to-second text-div font-medium rounded-br-xs border border-primare/80'
                              : 'bg-div/90 text-white border border-second/30 rounded-bl-xs'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 sm:gap-3 mb-1">
                            <span
                              className={`text-[10px] sm:text-[11px] font-bold truncate min-w-0 ${
                                isMe ? 'text-div' : 'text-[#38A1C7]'
                              }`}
                            >
                              {isMe ? 'You' : selectedContact.name}
                            </span>
                            <span
                              className={`text-[9px] sm:text-[10px] font-medium flex-shrink-0 ${
                                isMe ? 'text-div/80' : 'text-second/70'
                              }`}
                            >
                              {msg.time}
                            </span>
                          </div>

                          <p
                            className={`whitespace-pre-wrap [overflow-wrap:anywhere] leading-relaxed ${
                              isMe ? 'text-[#2e353c] font-semibold' : 'text-white'
                            }`}
                          >
                            {msg.text}
                          </p>

                          {isMe && (
                            <div className="flex justify-end mt-0.5 text-[10px] text-div">
                              <FaCheckDouble />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Real Message Input Bar */}
              <form
                onSubmit={handleSendMessage}
                className="p-2 sm:p-2.5 border-t border-second/20 bg-div/70 backdrop-blur-md flex items-center gap-1.5 sm:gap-2 flex-shrink-0"
              >
                <button
                  type="button"
                  onClick={() => toast('Attachment feature available in portfolio upload', { icon: '📎' })}
                  className="w-9 h-9 sm:w-auto sm:h-auto sm:p-2.5 flex items-center justify-center rounded-xl bg-div/60 border border-second/40 text-second hover:text-white hover:bg-div/80 hover:border-second transition-all cursor-pointer flex-shrink-0 touch-manipulation"
                  title="Attach Artwork"
                  aria-label="Attach artwork"
                >
                  <FaPaperclip className="text-xs sm:text-sm" />
                </button>

                <button
                  type="button"
                  onClick={() => setInputMessage((prev) => prev + ' 🎨 ')}
                  className="w-9 h-9 sm:w-auto sm:h-auto sm:p-2.5 flex items-center justify-center rounded-xl bg-div/60 border border-second/40 text-second hover:text-white hover:bg-div/80 hover:border-second transition-all cursor-pointer flex-shrink-0 touch-manipulation"
                  title="Add Emoji"
                  aria-label="Add emoji"
                >
                  <FaSmile className="text-xs sm:text-sm" />
                </button>

                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  enterKeyHint="send"
                  placeholder={`Send message to ${selectedContact.name}...`}
                  className="flex-1 py-2 sm:py-2.5 px-3 sm:px-4 rounded-xl bg-div/60 border border-second text-white placeholder-second/50 text-base sm:text-sm leading-tight focus:outline-none focus:ring-2 focus:ring-[#38A1C7]/50 focus:border-[#38A1C7] transition-all min-w-0"
                />

                <button
                  type="submit"
                  disabled={!inputMessage.trim()}
                  className="h-9 px-3 sm:h-auto sm:py-2.5 sm:px-4 rounded-xl text-div font-semibold text-xs sm:text-sm bg-second hover:opacity-95 transition-all duration-200 cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed border border-primare shadow-md flex items-center justify-center gap-1.5 flex-shrink-0 touch-manipulation"
                  title="Send Message"
                  aria-label="Send message"
                >
                  <span className="hidden sm:inline">Send</span>
                  <FaPaperPlane className="text-xs" />
                </button>
              </form>
            </>
          ) : (
            <div className="min-h-full flex flex-col items-center justify-center p-6 text-center text-slate-300 space-y-3 overflow-y-auto">
              <IoIosChatboxes className="text-5xl text-second/50" />
              <div>
                <h3 className="font-bold text-white text-base mb-1">
                  {contacts.length === 0 ? 'Add friends to start chatting' : 'Select a contact to chat'}
                </h3>
                <p className="text-xs text-second/70 max-w-sm">
                  {contacts.length === 0
                    ? 'Search for other registered users and send an add request. Once they accept, you can chat in real time.'
                    : 'Choose any friend from the contacts list to view or start your real conversation.'}
                </p>
              </div>
              {contacts.length === 0 && (
                <button
                  type="button"
                  onClick={openAddFriendModal}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-second text-div font-semibold text-xs sm:text-sm border border-primare shadow-md hover:opacity-95 transition-all cursor-pointer active:scale-95"
                >
                  <FaUserPlus />
                  <span>Add Friend</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add Friend Search Modal */}
      {showAddFriendModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
          onClick={closeAddFriendModal}
        >
          <div
            className="bg-div border border-div/80 rounded-2xl shadow-2xl max-w-md w-full max-h-[calc(100dvh_-_1.5rem)] sm:max-h-[calc(100dvh_-_2rem)] flex flex-col overflow-hidden p-3.5 sm:p-5 gap-3 sm:gap-4 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-second/20 pb-3 flex-shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <FaUserPlus className="text-[#38A1C7] flex-shrink-0" />
                <h3 className="font-bold text-sm sm:text-base truncate">Add Friend</h3>
              </div>
              <button
                type="button"
                onClick={closeAddFriendModal}
                className="p-1.5 rounded-lg text-second/70 hover:text-white hover:bg-white/10 cursor-pointer flex-shrink-0"
                aria-label="Close modal"
              >
                <FaTimes />
              </button>
            </div>

            {/* Search bar */}
            <div className="relative flex-shrink-0">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-second/70 text-xs pointer-events-none" />
              <input
                type="text"
                value={friendSearchQuery}
                onChange={(e) => setFriendSearchQuery(e.target.value)}
                placeholder="Search users by name or email..."
                autoFocus
                className="w-full pl-9 pr-9 py-2 rounded-xl bg-[#2e353c]/80 border border-second/50 text-white placeholder-second/50 text-base sm:text-sm leading-tight focus:outline-none focus:ring-2 focus:ring-[#38A1C7]/50 focus:border-[#38A1C7] transition-all"
              />
              {friendSearchQuery && (
                <button
                  type="button"
                  onClick={() => setFriendSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-second/70 hover:text-white p-1 cursor-pointer"
                  aria-label="Clear search"
                  title="Clear search"
                >
                  <FaTimes className="text-xs" />
                </button>
              )}
            </div>

            {/* Matching Users List */}
            <div className="flex-1 min-h-0 max-h-72 overflow-y-auto overscroll-contain space-y-2 pr-0.5">
              {discoverableUsers.length === 0 ? (
                <div className="py-8 text-center text-xs text-second/75 space-y-2">
                  <p>No other registered users available yet.</p>
                  <Link
                    to="/register"
                    onClick={closeAddFriendModal}
                    className="inline-flex items-center gap-1.5 text-primare hover:underline font-semibold"
                  >
                    <FaUserPlus className="text-[11px]" />
                    <span>Register Another Account</span>
                  </Link>
                </div>
              ) : filteredAddUsers.length === 0 ? (
                <div className="py-8 text-center text-xs text-second/75">
                  No users found matching &quot;{friendSearchQuery}&quot;.
                </div>
              ) : (
                filteredAddUsers.map((targetUser) => {
                  const status = getFriendStatus(user.email, targetUser.email);
                  const matchingIncoming =
                    status === 'incoming'
                      ? incomingRequests.find(
                          (r) => r.fromEmail.toLowerCase() === targetUser.email.toLowerCase()
                        )
                      : null;

                  return (
                    <div
                      key={targetUser.email}
                      className="p-2.5 rounded-xl bg-[#2e353c]/60 border border-second/20 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-[160px] flex-1">
                        <img
                          src={targetUser.avatar}
                          alt={targetUser.name}
                          className="w-9 h-9 rounded-xl object-cover border border-second/30 flex-shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs sm:text-sm font-bold text-white truncate">
                            {targetUser.name}
                          </p>
                          <p className="text-[10px] sm:text-[11px] text-second/70 truncate">
                            {targetUser.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0 ml-auto">
                        {status === 'none' && (
                          <button
                            type="button"
                            onClick={() => handleSendFriendRequest(targetUser)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#38A1C7] hover:bg-[#38A1C7]/90 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer active:scale-95"
                          >
                            <FaUserPlus className="text-[11px]" />
                            <span>Add</span>
                          </button>
                        )}

                        {status === 'outgoing' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFD700]/15 text-[#FFD700] border border-[#FFD700]/35 text-[11px] font-semibold">
                            <FaClock className="text-[10px]" />
                            <span>Pending</span>
                          </span>
                        )}

                        {status === 'incoming' && matchingIncoming && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleRespondToRequest(matchingIncoming, 'accepted')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 border border-emerald-500/40 text-[11px] font-semibold transition-all cursor-pointer"
                            >
                              <FaCheck className="text-[9px]" />
                              <span>Accept</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRespondToRequest(matchingIncoming, 'rejected')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 border border-rose-500/35 text-[11px] font-semibold transition-all cursor-pointer"
                            >
                              <FaTimes className="text-[9px]" />
                              <span>Reject</span>
                            </button>
                          </>
                        )}

                        {status === 'friends' && (
                          <button
                            type="button"
                            onClick={() => {
                              handleOpenConversation(targetUser);
                              closeAddFriendModal();
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold transition-all cursor-pointer"
                            title="Open chat"
                          >
                            <FaCheck className="text-[10px]" />
                            <span>Friends</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="pt-2 border-t border-second/20 flex items-center justify-end flex-shrink-0">
              <button
                type="button"
                onClick={closeAddFriendModal}
                className="text-xs bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg text-slate-300 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Switch User Modal (To easily test real two-way chat between accounts) */}
      {showSwitchModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
          onClick={() => setShowSwitchModal(false)}
        >
          <div
            className="bg-div border border-div/80 rounded-2xl shadow-2xl max-w-md w-full max-h-[calc(100dvh_-_1.5rem)] sm:max-h-[calc(100dvh_-_2rem)] flex flex-col overflow-hidden p-3.5 sm:p-5 gap-3 sm:gap-4 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-second/20 pb-3 flex-shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <FaExchangeAlt className="text-[#38A1C7] flex-shrink-0" />
                <h3 className="font-bold text-sm sm:text-base truncate">Switch User Account</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSwitchModal(false)}
                className="p-1.5 rounded-lg text-second/70 hover:text-white hover:bg-white/10 cursor-pointer flex-shrink-0"
                aria-label="Close modal"
              >
                <FaTimes />
              </button>
            </div>

            <p className="text-xs text-second/80 flex-shrink-0">
              Select any registered account to switch immediately and test the real two-way chat:
            </p>

            <div className="flex-1 min-h-0 max-h-60 overflow-y-auto overscroll-contain space-y-2 divide-y divide-white/5 pr-0.5">
              {allUsers.map((u) => {
                const isCurrent = u.email.toLowerCase() === user.email.toLowerCase();

                return (
                  <button
                    key={u.email}
                    type="button"
                    onClick={() => {
                      switchUser(u.email);
                      setMobileShowChat(false);
                      setShowSwitchModal(false);
                      toast.success(`Switched account to ${u.name}`);
                    }}
                    className={`w-full p-2.5 rounded-xl flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${
                      isCurrent
                        ? 'bg-gradient-to-r from-primare/30 to-second/20 border border-primare text-white font-semibold'
                        : 'hover:bg-white/10 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <img
                        src={u.avatar}
                        alt={u.name}
                        className="w-8 h-8 rounded-lg object-cover border border-second/30 flex-shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold truncate">{u.name}</p>
                        <p className="text-[10px] text-second/70 truncate">{u.email}</p>
                      </div>
                    </div>
                    {isCurrent ? (
                      <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30 flex-shrink-0">
                        Current
                      </span>
                    ) : (
                      <span className="text-[10px] text-second underline flex-shrink-0">Switch</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-second/20 flex flex-wrap items-center justify-between gap-2 flex-shrink-0">
              <Link
                to="/register"
                onClick={() => setShowSwitchModal(false)}
                className="inline-flex items-center gap-1.5 text-xs text-primare hover:underline font-semibold"
              >
                <FaUserPlus className="text-[11px]" />
                <span>Register New User</span>
              </Link>
              <button
                type="button"
                onClick={() => setShowSwitchModal(false)}
                className="text-xs bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg text-slate-300 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
