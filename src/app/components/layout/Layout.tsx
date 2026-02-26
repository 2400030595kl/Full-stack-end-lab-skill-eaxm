import { Outlet } from "react-router";
import { useState, useEffect } from "react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { LoginOverlay } from "../auth/LoginOverlay";
import { TourOverlay } from "../tour/TourOverlay";
import { store } from "../../lib/store";

export function Layout() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    // Check if user has logged in before
    const hasLoggedIn = localStorage.getItem('hasLoggedIn');
    if (hasLoggedIn) {
      setIsLoggedIn(true);
    }
  }, []);

  const handleLogin = () => {
    setIsLoggedIn(true);
    localStorage.setItem('hasLoggedIn', 'true');
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem('hasLoggedIn');
  };

  const handleStartTour = () => {
    setShowTour(true);
  };

  if (!isLoggedIn) {
    return <LoginOverlay onLogin={handleLogin} />;
  }

  return (
    <div 
      className="flex h-screen overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #071022 0%, #071426 100%)'
      }}
    >
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Topbar 
          onLogout={handleLogout}
          onStartTour={handleStartTour}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
        <main className="flex-1 overflow-auto p-6">
          <Outlet context={{ searchQuery }} />
        </main>
      </div>
      {showTour && <TourOverlay onClose={() => setShowTour(false)} />}
    </div>
  );
}
