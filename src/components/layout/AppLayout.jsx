import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

function AnimatedOutlet() {
  const location = useLocation();
  const [key, setKey] = useState(location.pathname);

  useEffect(() => {
    setKey(location.pathname);
  }, [location.pathname]);

  return (
    <div key={key} className="page-enter">
      <Outlet />
    </div>
  );
}

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  
  return (
    <div className="min-h-screen bg-[#09090B]">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
      <Header collapsed={collapsed} setCollapsed={setCollapsed} />
      <main className={`pt-[64px] transition-all duration-200 ${collapsed ? 'ml-[64px]' : 'ml-[240px]'}`}>
        <div className="max-w-[1400px] mx-auto p-6">
          <AnimatedOutlet />
        </div>
      </main>
    </div>
  );
}
