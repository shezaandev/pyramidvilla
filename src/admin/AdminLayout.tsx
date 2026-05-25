import { useState, useEffect } from "react";
import { Link, NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import { 
  LayoutDashboard, 
  MessageSquare, 
  CalendarDays, 
  IndianRupee, 
  Images, 
  BedDouble, 
  Star, 
  Quote, 
  FileEdit, 
  BarChart2, 
  LogOut, 
  Menu, 
  X, 
  ExternalLink,
  Receipt,
  BookOpen
} from "lucide-react";
import { useAdminAuth } from "./useAdminAuth";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../lib/firebase";
import { showToast } from "../components/Toast";

export function AdminLayout() {
  const { user, loading, logout } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [newInquiriesCount, setNewInquiriesCount] = useState(0);

  // Authenticated guard logic
  useEffect(() => {
    if (!loading && !user) {
      navigate("/admin/login");
    }
  }, [user, loading, navigate]);

  // Monitor real-time status of "new" inquiries for the sidebar badge
  useEffect(() => {
    if (!user) return;

    const q = query(collection(db, "inquiries"), where("status", "==", "new"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setNewInquiriesCount(snapshot.size);
    }, (error) => {
      console.error("Error loading inquiries count:", error);
    });

    return unsubscribe;
  }, [user]);

  const handleLogout = async () => {
    try {
      await logout();
      showToast("Logged out successfully");
      navigate("/admin/login");
    } catch (err: any) {
      showToast("Failed to log out: " + err.message, "error");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#090705]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C8860A]"></div>
      </div>
    );
  }

  if (!user) return null;

  const navItems = [
    { name: "Dashboard", path: "dashboard", icon: LayoutDashboard },
    { 
      name: "Inquiries", 
      path: "inquiries", 
      icon: MessageSquare, 
      badge: newInquiriesCount 
    },
    { name: "Billing", path: "billing", icon: Receipt },
    { name: "Availability", path: "availability", icon: CalendarDays },
    { name: "Pricing", path: "pricing", icon: IndianRupee },
    { name: "Gallery", path: "gallery", icon: Images },
    { name: "Rooms", path: "rooms", icon: BedDouble },
    { name: "Amenities", path: "amenities", icon: Star },
    { name: "Testimonials", path: "testimonials", icon: Quote },
    { name: "Welcome Book", path: "welcome-book", icon: BookOpen },
    { name: "Site Content", path: "site-content", icon: FileEdit },
    { name: "Analytics", path: "analytics", icon: BarChart2 }
  ];

  // Helper to get active route displayName
  const currentItem = navItems.find(item => location.pathname.endsWith(item.path));
  const pageTitle = currentItem ? currentItem.name : "Admin Panel";

  return (
    <div id="admin-workspace" className="min-h-screen bg-[#090705] text-[#F0E8D8] flex">
      {/* SIDEBAR FOR DESKTOP */}
      <aside 
        id="admin-sidebar" 
        className="hidden md:flex flex-col w-64 bg-[#160E08] border-r border-[#5A4A3A] fixed top-0 bottom-0 left-0 z-20"
      >
        {/* Brand Header */}
        <div className="p-6 border-b border-[#5A4A3A]/40 flex flex-col">
          <Link to="/" className="font-cinzel text-lg tracking-widest text-[#C8860A] uppercase hover:opacity-80">
            Pyramid Villa
          </Link>
          <span className="font-sans text-[10px] uppercase text-[#A89880] tracking-[0.2em] mt-1">
            Admin Workspace
          </span>
        </div>

        {/* Action navigation */}
        <nav className="flex-1 px-4 py-6 overflow-y-auto space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) => `
                  flex items-center justify-between px-4 py-3 rounded-lg text-xs uppercase tracking-wider font-sans font-medium transition-all group
                  ${isActive 
                    ? "bg-[#7A1C1C] border-l-4 border-[#C8860A] text-[#F0E8D8]" 
                    : "text-[#A89880] hover:bg-[#221409] hover:text-[#F0E8D8]"
                  }
                `}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4 text-[#C8860A] group-hover:scale-110 transition-transform" />
                  <span>{item.name}</span>
                </div>
                {item.badge && item.badge > 0 ? (
                  <span className="bg-[#A82828] text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                    {item.badge}
                  </span>
                ) : null}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer info & Logout */}
        <div className="p-4 border-t border-[#5A4A3A]/40 bg-[#090705]/40 flex flex-col gap-3">
          <div className="text-[10px] text-[#A89880] truncate font-sans px-2">
            Logged in as: <strong className="text-[#C8860A]">{user?.email}</strong>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-2.5 rounded-lg text-xs font-sans text-red-400 hover:bg-red-950/30 transition-colors uppercase tracking-wider font-semibold"
          >
            <LogOut className="w-4 h-4 text-red-500" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MOBILE HEADER/HAMBURGER */}
      <div 
        id="mobile-header" 
        className="md:hidden flex items-center justify-between w-full h-16 bg-[#160E08] border-b border-[#5A4A3A] px-4 fixed top-0 left-0 right-0 z-30"
      >
        <div className="flex flex-col">
          <span className="font-cinzel text-sm text-[#C8860A] tracking-wider uppercase">
            Pyramid Villa
          </span>
          <span className="font-sans text-[9px] uppercase text-[#A89880] tracking-widest leading-none">
            {pageTitle}
          </span>
        </div>
        
        <button 
          onClick={() => setMobileOpen(!mobileOpen)}
          className="text-[#F0E8D8] p-1.5 focus:outline-none"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* MOBILE DRAWER */}
      {mobileOpen && (
        <div 
          id="mobile-overlay" 
          className="md:hidden fixed inset-0 z-40 flex"
          role="dialog"
          aria-modal="true"
        >
          {/* Backdrop */}
          <div className="fixed inset-0 bg-black/80" onClick={() => setMobileOpen(false)} />
          
          {/* Drawer content */}
          <div className="relative flex flex-col w-5/6 max-w-xs bg-[#160E08] h-full border-r border-[#5A4A3A] p-6 z-50">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="font-cinzel text-base tracking-widest text-[#C8860A] uppercase">
                  Pyramid Villa
                </h3>
                <span className="font-sans text-[9px] uppercase text-[#A89880] tracking-widest">
                  by AuraStays
                </span>
              </div>
              <button onClick={() => setMobileOpen(false)} className="text-[#A89880]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.name}
                    to={item.path}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) => `
                      flex items-center justify-between px-4 py-2.5 rounded-lg text-xs uppercase tracking-wider font-sans font-medium transition-all
                      ${isActive 
                        ? "bg-[#7A1C1C] text-[#F0E8D8] border-l-4 border-[#C8860A]" 
                        : "text-[#A89880] hover:bg-[#221409] hover:text-[#F0E8D8]"
                      }
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4 text-[#C8860A]" />
                      <span>{item.name}</span>
                    </div>
                    {item.badge && item.badge > 0 ? (
                      <span className="bg-[#A82828] text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                        {item.badge}
                      </span>
                    ) : null}
                  </NavLink>
                );
              })}
            </nav>

            <div className="pt-4 border-t border-[#5A4A3A]/40 mt-auto">
              <p className="text-[10px] text-[#A89880] truncate font-sans px-2 mb-3">
                {user?.email}
              </p>
              <button
                onClick={() => {
                  setMobileOpen(false);
                  handleLogout();
                }}
                className="flex items-center gap-3 w-full px-4 py-2 rounded-lg text-xs font-sans text-red-400 hover:bg-red-950/30 transition-colors uppercase tracking-wider font-semibold"
              >
                <LogOut className="w-4 h-4 text-red-500" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DETAILED WORKSPACE CONTAINER */}
      <div id="admin-workspace-inner" className="flex-1 flex flex-col md:pl-64 pt-16 md:pt-0">
        {/* TOP BAR */}
        <header 
          id="admin-topbar" 
          className="hidden md:flex h-16 bg-[#160E08]/80 border-b border-[#5A4A3A]/40 px-8 items-center justify-between backdrop-blur sticky top-0 z-10"
        >
          <div className="flex flex-col">
            <h1 className="font-sans text-sm font-semibold uppercase tracking-widest text-[#C8860A]">
              {pageTitle}
            </h1>
            <span className="text-[10px] text-[#A89880] font-sans">
              Pyramid Villa Admin Management Shell
            </span>
          </div>

          <div className="flex items-center gap-6">
            <span className="text-xs text-[#A89880] font-mono">
              ROLE: <strong className="text-emerald-500">SUPER ADMIN</strong>
            </span>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 bg-[#221409] hover:bg-[#2E1C0C] text-[#E8A832] border border-[#C8860A]/40 px-4 py-2 rounded-lg text-[11px] uppercase tracking-widest font-semibold transition-all"
            >
              <span>View Live Site</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </header>

        {/* ACTIVE MODULE VIEW ROOT */}
        <main id="admin-content-view" className="flex-1 p-6 md:p-8 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
export default AdminLayout;
