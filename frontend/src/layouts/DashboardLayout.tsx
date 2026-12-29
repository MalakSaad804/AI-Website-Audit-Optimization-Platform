import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import PageTransition from "../components/PageTransition";

function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const location = useLocation();

  return (
    <div className="min-h-screen bg-[#050b19] text-white">

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="min-h-screen lg:ml-64">

        <Navbar
          onMenuClick={() =>
            setSidebarOpen((previous) => !previous)
          }
        />

        <main className="p-4 sm:p-7">

          <PageTransition key={location.pathname}>
            <Outlet />
          </PageTransition>

        </main>

      </div>

    </div>
  );
}

export default DashboardLayout;