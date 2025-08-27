import React, { useState, useEffect, createContext, useContext } from "react";
import Head from "next/head";
import { motion, AnimatePresence } from "framer-motion";

// ===========================
// 🌐 Auth & Global State Context
// ===========================
const AuthContext = createContext();
export function useAuth() { return useContext(AuthContext); }

export function AuthProvider({ children }) {
  const [user, setUser] = useState({ name: null, avatar: '/default-avatar.png' });
  const [loggedIn, setLoggedIn] = useState(false);
  const [notifications, setNotifications] = useState([]);

  // Helper actions (declare before useEffect to avoid timing/closure issues)
  const addNotification = (msg) => setNotifications(prev => [{ id: Date.now(), msg, read: false }, ...prev]);
  const markAsRead = (id) => setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  const removeNotification = (id) => setNotifications(prev => prev.filter(n => n.id !== id));

  useEffect(() => {
    try {
      const stored = localStorage.getItem('user');
      if (stored) {
        const storedUser = JSON.parse(stored);
        setUser(storedUser);
        setLoggedIn(true);
      }
    } catch (e) {
      console.warn('Unable to read user from localStorage', e);
    }

    // Demo: Add a notification after 3s
    const timer = setTimeout(() => addNotification('Willkommen zurück auf Huebi!'), 3000);
    return () => clearTimeout(timer);
  }, []);

  const login = (name, avatar) => {
    const newUser = { name, avatar: avatar || '/default-avatar.png' };
    try { localStorage.setItem('user', JSON.stringify(newUser)); } catch (e) { /* ignore */ }
    setUser(newUser);
    setLoggedIn(true);
  };

  const logout = () => {
    try { localStorage.removeItem('user'); } catch (e) {}
    setUser({ name: null, avatar: '/default-avatar.png' });
    setLoggedIn(false);
    setNotifications([]);
  };

  const updateAvatar = (newAvatar) => {
    const updatedUser = { ...user, avatar: newAvatar };
    try { localStorage.setItem('user', JSON.stringify(updatedUser)); } catch (e) {}
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider value={{ user, loggedIn, login, logout, updateAvatar, notifications, addNotification, markAsRead, removeNotification }}>
      {children}
    </AuthContext.Provider>
  );
}

// ===========================
// Navbar + Sidebar + Avatar + Notifications
// ===========================
function NavbarSidebar({ navLinks = [], socials = [] }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [avatarDropdown, setAvatarDropdown] = useState(false);
  const [notifDropdown, setNotifDropdown] = useState(false);
  const { user, loggedIn, login, logout, updateAvatar, notifications, markAsRead, removeNotification } = useAuth();

  const handleAvatarUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        // use reader.result which is more reliable inside onload
        updateAvatar(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <>
      <nav className="flex items-center justify-between px-4 py-3 bg-white/5 backdrop-blur">
        <div className="flex items-center gap-2 font-bold text-xl">Huebi</div>
        <input type="text" placeholder="Search..." className="px-2 py-2 rounded border border-white/20 bg-transparent text-black dark:text-white" />
        <div className="flex items-center gap-3">

          {/* Notifications Bell */}
          <div className="relative">
            <button onClick={() => setNotifDropdown(v => !v)} className="text-2xl relative">🔔
              {notifications.some(n => !n.read) && <span className="absolute top-0 right-0 w-2 h-2 bg-red-600 rounded-full"></span>}
            </button>
            <AnimatePresence>
              {notifDropdown && (
                <motion.div className="absolute right-0 mt-2 w-64 bg-white/5 dark:bg-[#111827] border border-white/10 rounded-lg shadow-lg flex flex-col z-50 max-h-64 overflow-y-auto"
                  initial={{ opacity: 0, y: -10 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-10 }}>
                  {notifications.length === 0 ? <div className="p-4 text-center text-sm opacity-70">Keine Benachrichtigungen</div> : 
                    notifications.map(n => (
                      <div key={n.id} className={`p-3 border-b border-white/10 ${n.read ? 'opacity-70' : 'font-bold'} flex justify-between items-center`}>
                        <span>{n.msg}</span>
                        <div className="flex gap-1">
                          {!n.read && <button onClick={() => markAsRead(n.id)} className="text-xs px-1 py-0.5 bg-green-600 rounded text-white">✔</button>}
                          <button onClick={() => removeNotification(n.id)} className="text-xs px-1 py-0.5 bg-red-600 rounded text-white">✖</button>
                        </div>
                      </div>
                    ))
                  }
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Avatar */}
          <div className="relative">
            <img src={user?.avatar || '/default-avatar.png'} alt="Avatar" className="w-10 h-10 rounded-full cursor-pointer border border-white/20" onClick={() => setAvatarDropdown(v => !v)} />
            <AnimatePresence>
              {avatarDropdown && (
                <motion.div className="absolute right-0 mt-2 w-48 bg-white/5 dark:bg-[#111827] border border-white/10 rounded-lg shadow-lg flex flex-col z-50"
                  initial={{ opacity: 0, y: -10 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-10 }}>
                  {!loggedIn ? (
                    <>
                      <button onClick={()=>login('DemoUser')} className="px-4 py-2 hover:bg-white/10 text-left">Login</button>
                      <button onClick={()=>login('DemoUser')} className="px-4 py-2 hover:bg-white/10 text-left">Signup</button>
                    </>
                  ) : (
                    <>
                      <label className="px-4 py-2 hover:bg-white/10 cursor-pointer">Avatar ändern<input type="file" onChange={handleAvatarUpload} className="hidden" /></label>
                      <button onClick={logout} className="px-4 py-2 hover:bg-white/10 text-left">Logout</button>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Hamburger Menu */}
          <button onClick={() => setSidebarOpen(true)} className="text-3xl">☰</button>
        </div>
      </nav>

      {/* Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div className="fixed inset-0 bg-black/50 z-40" initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} onClick={()=>setSidebarOpen(false)} />
            <motion.div className="fixed right-0 top-0 h-full w-72 bg-white/5 dark:bg-[#111827] z-50 p-6 flex flex-col gap-4 overflow-y-auto"
              initial={{ x:'100%' }} animate={{ x:0 }} exit={{ x:'100%' }} transition={{ type:'tween', duration:0.3 }}
              drag="x" dragDirectionLock dragConstraints={{ left:0, right:0 }} dragElastic={0.2} onDragEnd={(e, info) => { if(info.offset.x > 100) setSidebarOpen(false) }}>
              <button onClick={()=>setSidebarOpen(false)} className="self-end text-3xl mb-4">×</button>
              {navLinks.map(link => <a key={link.label} href={link.href} className="block py-3 hover:underline text-lg">{link.label}</a>)}
              <div className="mt-4 border-t border-white/10 pt-4 flex flex-col gap-2">
                {socials.map(s => <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="hover:underline text-lg">{s.label}</a>)}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

export default function HuebiSite() {
  const [resetKey,setResetKey] = useState(0);

  return (
    <AuthProvider>
      <Head>
        <title>Huebi – Gaming. Livestreams. Community.</title>
        <meta name="description" content="Deutschsprachiger Creator mit Fokus auf Nintendo, Challenges & Live-Interaktion."/>
        <link rel="icon" href="/favicon.ico"/>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#0f172a" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      </Head>
      <NavbarSidebar 
        navLinks={[
          { label: "Startseite", href: "/" },
          { label: "Impressum", href: "/impressum" },
          { label: "Datenschutz", href: "/datenschutz" },
          { label: "Video", href: "#video" },
          { label: "Stream", href: "#stream" },
          { label: "Stats", href: "#stats" },
          { label: "Schedule", href: "#schedule" },
          { label: "Kontakt", href: "#contact" },
        ]}
        socials={[
          { label: "YouTube", href: "https://www.youtube.com/@Huebi" },
          { label: "Twitch", href: "https://www.twitch.tv/huebi" },
          { label: "Instagram", href: "https://www.instagram.com/huebilp/" },
          { label: "X (Twitter)", href: "https://x.com/huebi_lp" },
        ]}
      />
      <main className="min-h-screen bg-gradient-to-b from-[#f9fafb] via-[#f3f4f6] to-[#e5e7eb] dark:from-[#0f172a] dark:via-[#0b1225] dark:to-[#090e1d] text-black dark:text-white transition-colors p-6">
        <h2 className="text-3xl font-bold mb-4">Neueste Inhalte</h2>
        {/* Hier YouTube/Twitch Embed Komponenten einfügen */}
      </main>
    </AuthProvider>
  );
}
