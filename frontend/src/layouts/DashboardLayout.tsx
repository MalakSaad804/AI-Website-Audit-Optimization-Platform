import { useState } from "react";

import {
  Outlet,
  useLocation,
} from "react-router-dom";

import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import PageTransition from "../components/PageTransition";

// ==========================================
// Dashboard Layout
// ==========================================

function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] =
    useState(false);

  const location = useLocation();

  function handleSidebarToggle() {
    setSidebarOpen(
      (previous) => !previous
    );
  }

  function handleSidebarClose() {
    setSidebarOpen(false);
  }

  return (
    <div className="dashboard-shell bg-[#050b19] text-white">

      {/* Responsive Sidebar */}

      <Sidebar
        isOpen={sidebarOpen}
        onClose={handleSidebarClose}
      />

      {/* Main Workspace */}

      <div className="dashboard-workspace min-w-0 lg:ml-64">

        {/* Responsive Navbar */}

        <Navbar
          onMenuClick={handleSidebarToggle}
        />

        {/* Main Page Content */}

        <main
          id="main-content"
          className="dashboard-main min-w-0 px-3 py-4 sm:px-5 sm:py-6 lg:px-7 lg:py-7"
        >

          <div className="dashboard-page">

            <PageTransition
              key={location.pathname}
            >

              <Outlet />

            </PageTransition>

          </div>

        </main>

      </div>

    </div>
  );
}

export default DashboardLayout;