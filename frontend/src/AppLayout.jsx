import React from "react";
import { Outlet } from "react-router-dom";
import FloatingSidebar from "./components/FloatingSidebar";
import MobileBottomNav from "./components/MobileBottomNav";

export default function AppLayout() {
  return (
    <div className="app-layout">
      <FloatingSidebar />
      <main className="app-main">
        <Outlet />
      </main>
      <MobileBottomNav />
    </div>
  );
}
