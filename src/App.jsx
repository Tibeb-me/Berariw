import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useContext } from 'react';
import { AuthProvider, AuthContext } from './context/AuthContext.jsx';
import UpdatePrompt from './components/UpdatePrompt.jsx';

// Pages
import Dashboard from './pages/Dashboard.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import Post from './pages/Post.jsx';
import Account from './pages/Account.jsx';
import Messages from './pages/Messages.jsx';
import Support from './pages/Support.jsx';
import ListingDetailPage from './pages/ListingDetailPage.jsx';
import Shop from './components/shop/Shop.jsx';
import ShopProfileView from './components/shop/ShopProfileView.jsx';
import EditShopProfile from './components/shop/EditShopProfile.jsx';

// Edit Pages (from accountmodal.jsx)
import { 
  EditCarPage, 
  EditHousePage, 
  EditOthersPage 
} from './pages/accountmodal.jsx';

// Admin Pages
import AdminPayments from './pages/AdminPayments.jsx';
import AdminUsers from './pages/AdminUsers.jsx';
import AdminListings from './pages/AdminListings.jsx';
import AdminSupport from './pages/AdminSupport.jsx';

import './index.css';

// 🔹 AdminRoute wrapper
const AdminRoute = ({ children }) => {
  const { user } = useContext(AuthContext);

  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/dashboard" replace />;

  return children;
};

// 🔹 ProtectedRoute wrapper (requires login)
const ProtectedRoute = ({ children }) => {
  const { user } = useContext(AuthContext);

  if (!user) return <Navigate to="/login" replace />;

  return children;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <UpdatePrompt />
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/listing/:id" element={<ListingDetailPage />} />
          
          {/* ✅ PUBLIC ROUTE - Shop Profile (QR Code Ready) */}
          <Route path="/shop/profile/:id" element={<ShopProfileView />} />

          {/* User Protected Routes */}
          <Route path="/post" element={<ProtectedRoute><Post /></ProtectedRoute>} />
          <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
          <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
          <Route path="/support" element={<ProtectedRoute><Support /></ProtectedRoute>} />
          <Route path="/shop" element={<ProtectedRoute><Shop /></ProtectedRoute>} />
          <Route path="/shop/profile/edit" element={<ProtectedRoute><EditShopProfile /></ProtectedRoute>} />

          {/* Edit Listing Routes - Protected */}
          <Route path="/edit-car/:id" element={<ProtectedRoute><EditCarPage /></ProtectedRoute>} />
          <Route path="/edit-house/:id" element={<ProtectedRoute><EditHousePage /></ProtectedRoute>} />
          <Route path="/edit-others/:id" element={<ProtectedRoute><EditOthersPage /></ProtectedRoute>} />

          {/* Admin Routes */}
          <Route path="/admin" element={<AdminRoute><Navigate to="/admin/payments" replace /></AdminRoute>} />
          <Route path="/admin/payments" element={<AdminRoute><AdminPayments /></AdminRoute>} />
          <Route path="/admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />
          <Route path="/admin/users/:id" element={<AdminRoute><AdminUsers /></AdminRoute>} />
          <Route path="/admin/listings" element={<AdminRoute><AdminListings /></AdminRoute>} />
          <Route path="/admin/support" element={<AdminRoute><AdminSupport /></AdminRoute>} />

          {/* 404 Fallback */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;