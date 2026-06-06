import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuthStore } from './store/authStore';

// Route Guards
import { ProtectedRoute, GuestRoute, RoleRoute } from './components/auth/ProtectedRoute';

// Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import VerifyOTP from './pages/auth/VerifyOTP';
import SelectRole from './pages/auth/SelectRole';
// import ForgotPassword from './pages/ForgotPassword';

import Dashboard from './pages/Dashboard';
import VendorList from './pages/vendors/VendorList';
import VendorForm from './pages/vendors/VendorForm';
import VendorDetail from './pages/vendors/VendorDetail';
import RFQList from './pages/rfq/RFQList';
import RFQCreate from './pages/rfq/CreateRFQ';
import RFQDetail from './pages/rfq/RFQDetail';
import QuotationCompare from './pages/rfq/CompareQuotations';
import QuotationList from './pages/quotations/QuotationList';
import QuotationSubmit from './pages/quotations/QuotationSubmit';
import Approvals from './pages/approvals/ApprovalQueue';
import ApprovalDetail from './pages/approvals/ApprovalDetail';
import OrderList from './pages/orders/OrderList';
import OrderDetail from './pages/orders/OrderDetail';
// import InvoiceDetail from './pages/orders/InvoiceDetail';
import ActivityLogs from './pages/ActivityLogs';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
// import NotFound from './pages/NotFound';
import AppLayout from './components/layout/AppLayout';

export default function App() {
  const checkAuth = useAuthStore(s => s.checkAuth);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Public / Guest-only routes */}
        <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
        <Route path="/verify-otp" element={<VerifyOTP />} />
        <Route path="/select-role" element={<SelectRole />} />
        {/* <Route path="/forgot-password" element={<GuestRoute><ForgotPassword /></GuestRoute>} /> */}

        {/* Authenticated app routes */}
        <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />

          {/* Vendors — admin + officer */}
          <Route path="vendors" element={
            <RoleRoute roles={['admin', 'procurement_officer']}><VendorList /></RoleRoute>
          } />
          <Route path="vendors/new" element={
            <RoleRoute roles={['admin', 'procurement_officer']}><VendorForm /></RoleRoute>
          } />
          <Route path="vendors/:id" element={
            <RoleRoute roles={['admin', 'procurement_officer']}><VendorDetail /></RoleRoute>
          } />
          <Route path="vendors/:id/edit" element={
            <RoleRoute roles={['admin', 'procurement_officer']}><VendorForm /></RoleRoute>
          } />

          {/* RFQs */}
          <Route path="rfq" element={<ProtectedRoute><RFQList /></ProtectedRoute>} />
          <Route path="rfq/create" element={
            <RoleRoute roles={['admin', 'procurement_officer']}><RFQCreate /></RoleRoute>
          } />
          <Route path="rfq/:id" element={<ProtectedRoute><RFQDetail /></ProtectedRoute>} />
          <Route path="rfq/:id/compare" element={
            <RoleRoute roles={['admin', 'procurement_officer', 'manager']}><QuotationCompare /></RoleRoute>
          } />

          {/* Quotations */}
          <Route path="quotations" element={<ProtectedRoute><QuotationList /></ProtectedRoute>} />
          <Route path="quotations/submit/:rfqId" element={
            <RoleRoute roles={['vendor']}><QuotationSubmit /></RoleRoute>
          } />

          {/* Approvals — manager + admin */}
          <Route path="approvals" element={
            <RoleRoute roles={['admin', 'manager']}><Approvals /></RoleRoute>
          } />
          <Route path="approvals/:id" element={
            <RoleRoute roles={['admin', 'manager']}><ApprovalDetail /></RoleRoute>
          } />

          {/* Purchase Orders & Invoices */}
          <Route path="orders" element={<ProtectedRoute><OrderList /></ProtectedRoute>} />
          <Route path="orders/:id" element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />
          <Route path="invoices" element={<ProtectedRoute><OrderList invoiceMode /></ProtectedRoute>} />
          {/* <Route path="invoices/:id" element={<ProtectedRoute><InvoiceDetail /></ProtectedRoute>} /> */}

          {/* Logs, Reports, Settings */}
          <Route path="logs" element={
            <RoleRoute roles={['admin', 'procurement_officer', 'manager']}><ActivityLogs /></RoleRoute>
          } />
          <Route path="reports" element={
            <RoleRoute roles={['admin', 'procurement_officer', 'manager']}><Reports /></RoleRoute>
          } />
          <Route path="settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        </Route>

        {/* <Route path="*" element={<NotFound />} /> */}
      </Routes>
    </BrowserRouter>
  );
}
