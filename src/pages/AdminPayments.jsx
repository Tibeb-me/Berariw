import React, { useState, useEffect, useContext, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import Subscription from './Subscription';
import './AdminPayments.css';

const API_BASE_URL = 'https://berariw.negattech.com/api';

const AdminPayments = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [verifiedAmount, setVerifiedAmount] = useState('');
  const [statusFilter, setStatusFilter] = useState('pending');
  const [methodFilter, setMethodFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [totalUserBalance, setTotalUserBalance] = useState(0);
  const [uniqueUserCount, setUniqueUserCount] = useState(0);
  
  // Updated dashboard stats with more user statistics
  const [dashboardStats, setDashboardStats] = useState({
    // User statistics
    totalUsers: 0,           // This will now show 27
    totalAdmins: 0,
    totalRegularUsers: 0,
    activeUsers: 0,
    suspendedUsers: 0,
    bannedUsers: 0,
    usersWithShop: 0,
    // Listing statistics
    totalListings: 0,
    carsCount: 0,
    housesCount: 0,
    othersCount: 0,
    // Payment statistics
    totalRevenue: 0,
    pendingPayments: 0,
    verifiedPayments: 0,
    rejectedPayments: 0,
    verified_today: 0,
    revenue_today: 0,
    monthly_revenue: 0,
    // Subscription statistics
    activeSubscriptions: 0,
    pendingSubscriptions: 0,
    subscriptionRevenue: 0,
    subscriptionRevenueToday: 0,
    subscriptionRevenueMonth: 0
  });
  
  const [activityLogs, setActivityLogs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [newPaymentsCount, setNewPaymentsCount] = useState(0);
  const [lastCheckTime, setLastCheckTime] = useState(null);
  const [realTimeUpdates, setRealTimeUpdates] = useState({
    new_payments: 0,
    new_subscriptions: 0,
    new_notifications: 0,
    total_new: 0,
    payment_details: [],
    subscription_details: [],
    has_updates: false
  });
  const [isPolling, setIsPolling] = useState(true);
  const [activeTab, setActiveTab] = useState('payments');
  
  const navigate = useNavigate();
  const { user, isAdmin, loading: authLoading } = useContext(AuthContext);
  const pollingRef = useRef(null);

  // Consolidated API call function
  const callAdminAPI = async (action, data = null, method = 'GET') => {
    try {
      let url = `${API_BASE_URL}/admin_payments.php?action=${action}`;
      
      if (method === 'GET' && data) {
        const params = new URLSearchParams(data).toString();
        url += `&${params}`;
      }

      const options = {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
      };

      if (method === 'POST' && data) {
        options.body = JSON.stringify(data);
      }

      const response = await fetch(url, options);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result;
    } catch (error) {
      console.error(`API Error (${action}):`, error);
      throw error;
    }
  };

  useEffect(() => {
    if (authLoading) return;
    
    if (!user) {
      navigate('/login');
      return;
    }
    
    if (!isAdmin) {
      navigate('/');
      return;
    }
    
    fetchAllData();
    startPolling();
    
    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
    
    return () => {
      stopPolling();
    };
  }, [statusFilter, methodFilter, dateFilter, searchQuery, user, isAdmin, authLoading, navigate]);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      
      // Fetch payments with current filters
      const paymentsData = await callAdminAPI('get_payments', {
        status: statusFilter,
        method: methodFilter,
        date: dateFilter,
        search: searchQuery
      });
      
      if (paymentsData.success) {
        setPayments(paymentsData.payments || []);
        setTotalUserBalance(paymentsData.total_user_balance || 0);
        setUniqueUserCount(paymentsData.unique_user_count || 0);
      } else {
        console.error('Failed to fetch payments:', paymentsData.message);
      }
      
      // Fetch dashboard stats - NOW INCLUDES ALL USER COUNTS
      const statsData = await callAdminAPI('get_stats');
      
      if (statsData.success && statsData.stats) {
        setDashboardStats({
          // User statistics - THESE ARE THE CORRECT TOTAL COUNTS
          totalUsers: statsData.stats.total_users || 0,
          totalAdmins: statsData.stats.total_admins || 0,
          totalRegularUsers: statsData.stats.total_regular_users || 0,
          activeUsers: statsData.stats.active_users || 0,
          suspendedUsers: statsData.stats.suspended_users || 0,
          bannedUsers: statsData.stats.banned_users || 0,
          usersWithShop: statsData.stats.users_with_shop || 0,
          // Listing statistics
          totalListings: statsData.stats.total_listings || 0,
          carsCount: statsData.stats.cars_count || 0,
          housesCount: statsData.stats.houses_count || 0,
          othersCount: statsData.stats.others_count || 0,
          // Payment statistics
          totalRevenue: statsData.stats.total_revenue || 0,
          pendingPayments: statsData.stats.pending_payments || 0,
          verifiedPayments: statsData.stats.verified_payments || 0,
          rejectedPayments: statsData.stats.rejected_payments || 0,
          verified_today: statsData.stats.verified_today || 0,
          revenue_today: statsData.stats.revenue_today || 0,
          monthly_revenue: statsData.stats.monthly_revenue || 0,
          // Subscription statistics
          activeSubscriptions: statsData.stats.active_subscriptions || 0,
          pendingSubscriptions: statsData.stats.pending_subscriptions || 0,
          subscriptionRevenue: statsData.stats.subscription_revenue || 0,
          subscriptionRevenueToday: statsData.stats.subscription_revenue_today || 0,
          subscriptionRevenueMonth: statsData.stats.subscription_revenue_month || 0
        });
      } else {
        console.error('Failed to fetch stats:', statsData?.message);
        setDashboardStats({
          totalUsers: 0,
          totalAdmins: 0,
          totalRegularUsers: 0,
          activeUsers: 0,
          suspendedUsers: 0,
          bannedUsers: 0,
          usersWithShop: 0,
          totalListings: 0,
          carsCount: 0,
          housesCount: 0,
          othersCount: 0,
          totalRevenue: 0,
          pendingPayments: 0,
          verifiedPayments: 0,
          rejectedPayments: 0,
          verified_today: 0,
          revenue_today: 0,
          monthly_revenue: 0,
          activeSubscriptions: 0,
          pendingSubscriptions: 0,
          subscriptionRevenue: 0,
          subscriptionRevenueToday: 0,
          subscriptionRevenueMonth: 0
        });
      }
      
      // Fetch activity logs
      const activityData = await callAdminAPI('get_activity_logs', { limit: 10 });
      if (activityData.success) {
        setActivityLogs(activityData.logs || []);
      }
      
      // Fetch notifications
      const notificationsData = await callAdminAPI('get_notifications', { 
        unread_only: 'true', 
        limit: 10 
      });
      if (notificationsData.success) {
        setNotifications(notificationsData.notifications || []);
      }
      
      // Set initial check time
      setLastCheckTime(new Date().toISOString());
      
    } catch (error) {
      setError('Failed to load data. Please try again.');
      console.error('Error fetching data:', error);
      setDashboardStats({
        totalUsers: 0,
        totalAdmins: 0,
        totalRegularUsers: 0,
        activeUsers: 0,
        suspendedUsers: 0,
        bannedUsers: 0,
        usersWithShop: 0,
        totalListings: 0,
        carsCount: 0,
        housesCount: 0,
        othersCount: 0,
        totalRevenue: 0,
        pendingPayments: 0,
        verifiedPayments: 0,
        rejectedPayments: 0,
        verified_today: 0,
        revenue_today: 0,
        monthly_revenue: 0,
        activeSubscriptions: 0,
        pendingSubscriptions: 0,
        subscriptionRevenue: 0,
        subscriptionRevenueToday: 0,
        subscriptionRevenueMonth: 0
      });
    } finally {
      setLoading(false);
    }
  };

  const startPolling = () => {
    stopPolling();
    
    if (!isPolling) return;
    
    pollingRef.current = setInterval(async () => {
      await checkRealtimeUpdates();
    }, 10000);
  };

  const stopPolling = () => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  };

  const checkRealtimeUpdates = async () => {
    if (!user || !isPolling) return;
    
    try {
      const data = await callAdminAPI('get_realtime_updates', {
        admin_id: user.id,
        last_check: lastCheckTime || new Date(Date.now() - 60000).toISOString()
      });
      
      if (data.success && data.has_updates) {
        setRealTimeUpdates({
          new_payments: data.new_payments,
          new_subscriptions: data.new_subscriptions || 0,
          new_notifications: data.new_notifications,
          total_new: data.total_new,
          payment_details: data.payment_details || [],
          subscription_details: data.subscription_details || [],
          has_updates: data.has_updates
        });
        
        if (data.new_payments > 0) {
          setNewPaymentsCount(prev => prev + data.new_payments);
        }
        
        const totalNew = (data.new_payments || 0);
        if (totalNew > 0 && Notification.permission === 'granted') {
          new Notification(`New Payment${totalNew > 1 ? 's' : ''} Received`, {
            body: `You have ${totalNew} new pending payment${totalNew > 1 ? 's' : ''}`,
            icon: '/favicon.ico',
            badge: '/favicon.ico'
          });
        }
        
        if (data.new_payments > 0 && activeTab === 'payments') {
          fetchAllData();
        }
        
        setLastCheckTime(data.last_check);
      }
    } catch (error) {
      console.error('Realtime updates error:', error);
    }
  };

  const handleBellClick = () => {
    const willShow = !showNotifications;
    if (willShow) {
      markNotificationsSeen();
      setNewPaymentsCount(0);
      setRealTimeUpdates(prev => ({ ...prev, has_updates: false }));
    }
    setShowNotifications(willShow);
  };

  const markNotificationsSeen = async () => {
    if (!user) return;
    
    try {
      await callAdminAPI('mark_notifications_seen', {
        admin_id: user.id
      });
      
      const notificationsData = await callAdminAPI('get_notifications', { 
        unread_only: 'true', 
        limit: 10 
      });
      if (notificationsData.success) {
        setNotifications(notificationsData.notifications || []);
      }
    } catch (error) {
      console.error('Error marking notifications as seen:', error);
    }
  };

  const markNotificationAsRead = async (notificationId) => {
    try {
      await callAdminAPI('read_notification', { notification_id: notificationId }, 'POST');
      setNotifications(notifications.filter(n => n.id !== notificationId));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const clearAllNotifications = async () => {
    try {
      await callAdminAPI('clear_notifications', null, 'POST');
      setNotifications([]);
      setNewPaymentsCount(0);
      setRealTimeUpdates(prev => ({ ...prev, has_updates: false }));
    } catch (error) {
      console.error('Error clearing notifications:', error);
    }
  };

  const getScreenshotUrl = (screenshotUrl) => {
    if (!screenshotUrl) return null;
    
    let cleanUrl = screenshotUrl;
    cleanUrl = cleanUrl.replace(/^uploads\//, '');
    cleanUrl = cleanUrl.replace(/^payments\//, '');
    
    return `${API_BASE_URL.replace('/api', '')}/uploads/payments/${cleanUrl}`;
  };

  const openPaymentModal = (payment) => {
    setSelectedPayment(payment);
    setVerifiedAmount(payment.amount || '');
    setShowModal(true);
    setError('');
    setSuccess('');
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedPayment(null);
    setVerifiedAmount('');
    setProcessing(false);
  };

  const handleVerifyPayment = async () => {
    if (!verifiedAmount || parseFloat(verifiedAmount) <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    setProcessing(true);
    setError('');
    setSuccess('');

    try {
      const adminNotes = document.getElementById('adminNotes')?.value || '';
      const data = await callAdminAPI('verify_payment', {
        payment_id: selectedPayment.id,
        verified_amount: parseFloat(verifiedAmount),
        admin_notes: adminNotes,
        admin_id: user.id
      }, 'POST');

      if (data.success) {
        setSuccess('Payment verified successfully! Balance updated.');
        fetchAllData();
        setTimeout(() => {
          closeModal();
        }, 2000);
      } else {
        setError(data.message || 'Failed to verify payment');
      }
    } catch (error) {
      console.error('Error verifying payment:', error);
      setError('Failed to verify payment. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const handleRejectPayment = async () => {
    if (!window.confirm('Are you sure you want to reject this payment? This action cannot be undone.')) {
      return;
    }

    setProcessing(true);
    setError('');
    setSuccess('');

    try {
      const rejectionReason = document.getElementById('rejectionReason')?.value || 'Payment rejected by admin';
      const data = await callAdminAPI('reject_payment', {
        payment_id: selectedPayment.id,
        rejection_reason: rejectionReason,
        admin_id: user.id
      }, 'POST');

      if (data.success) {
        setSuccess('Payment rejected successfully!');
        fetchAllData();
        setTimeout(() => {
          closeModal();
        }, 2000);
      } else {
        setError(data.message || 'Failed to reject payment');
      }
    } catch (error) {
      console.error('Error rejecting payment:', error);
      setError('Failed to reject payment. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case 'pending': return <span className="badge badge-warning">⏳ Pending</span>;
      case 'verified': return <span className="badge badge-success">✓ Verified</span>;
      case 'rejected': return <span className="badge badge-danger">✗ Rejected</span>;
      case 'active': return <span className="badge badge-success">✓ Active</span>;
      case 'expired': return <span className="badge badge-secondary">⏰ Expired</span>;
      case 'cancelled': return <span className="badge badge-danger">✗ Cancelled</span>;
      default: return <span className="badge badge-secondary">{status}</span>;
    }
  };

  const calculatePaymentTotals = () => {
    let pendingCount = 0;
    let pendingAmount = 0;
    let verifiedCount = 0;
    let verifiedAmount = 0;
    let rejectedCount = 0;

    payments.forEach(payment => {
      if (payment.status === 'pending') {
        pendingCount++;
        pendingAmount += parseFloat(payment.amount || 0);
      } else if (payment.status === 'verified') {
        verifiedCount++;
        verifiedAmount += parseFloat(payment.verified_amount || payment.amount || 0);
      } else if (payment.status === 'rejected') {
        rejectedCount++;
      }
    });

    return { 
      pendingCount, 
      pendingAmount, 
      verifiedCount, 
      verifiedAmount,
      rejectedCount
    };
  };

  const exportPaymentsToCSV = () => {
    const exportUrl = `${API_BASE_URL}/admin_payments.php?action=export_payments&status=${statusFilter}&method=${methodFilter}&date=${dateFilter}`;
    window.open(exportUrl, '_blank');
  };

  const togglePolling = () => {
    setIsPolling(!isPolling);
    if (!isPolling) {
      startPolling();
    } else {
      stopPolling();
    }
  };

  const totalUnreadCount = notifications.length + newPaymentsCount;

  if (authLoading) {
    return (
      <div className="admin-container">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="admin-container">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>You must be an administrator to access this page.</p>
          <button onClick={() => navigate('/login')} className="btn btn-primary">
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  const paymentTotals = calculatePaymentTotals();

  return (
    <div className="admin-payments-container">
      {/* Header */}
      <header className="admin-header">
        <div className="header-left">
          <h1>Admin Dashboard</h1>
          <p className="welcome-text">Welcome back, <span className="admin-name">{user.name || user.username}</span></p>
          {realTimeUpdates.has_updates && (
            <div className="real-time-alert">
              <span className="alert-dot"></span>
              <span className="alert-text">New updates available</span>
            </div>
          )}
        </div>
        <div className="header-right">
          <div className="header-support-btn">
            <Link to="/admin/support" className="btn-action btn-support">
              ⚙️ Support
            </Link>
          </div>
          
          <div className="notification-wrapper">
            <button 
              className="notification-btn"
              onClick={handleBellClick}
            >
              🔔
              {totalUnreadCount > 0 && (
                <span className="notification-badge">{totalUnreadCount}</span>
              )}
            </button>
            {showNotifications && (
              <div className="notifications-dropdown">
                <div className="notifications-header">
                  <h4>🔔 Notifications</h4>
                  <div className="notification-controls">
                    <button 
                      className={`btn-icon btn-sm ${isPolling ? 'active' : ''}`}
                      onClick={togglePolling}
                      title={isPolling ? 'Real-time updates ON' : 'Real-time updates OFF'}
                    >
                      {isPolling ? '🔴' : '⚪'}
                    </button>
                    <button 
                      className="clear-notifications"
                      onClick={clearAllNotifications}
                    >
                      Clear All
                    </button>
                  </div>
                </div>
                
                {/* New Payments Alert */}
                {newPaymentsCount > 0 && (
                  <div className="notification-alert new-payments">
                    <div className="alert-icon">💰</div>
                    <div className="alert-content">
                      <strong>{newPaymentsCount} new pending payment{newPaymentsCount > 1 ? 's' : ''}</strong>
                      <p>Click to view pending payments</p>
                    </div>
                    <button 
                      className="btn-view"
                      onClick={() => {
                        setActiveTab('payments');
                        setStatusFilter('pending');
                        setShowNotifications(false);
                        setNewPaymentsCount(0);
                        setRealTimeUpdates(prev => ({ ...prev, has_updates: false }));
                      }}
                    >
                      View
                    </button>
                  </div>
                )}
                
                {/* Payment Details */}
                {realTimeUpdates.payment_details.length > 0 && (
                  <div className="payment-details-section">
                    <h5>Recent Payments:</h5>
                    {realTimeUpdates.payment_details.map(payment => (
                      <div key={payment.id} className="payment-detail-item">
                        <div className="payment-amount">{payment.amount} Birr</div>
                        <div className="payment-info">
                          <div className="payment-user">{payment.user_name}</div>
                          <div className="payment-method">{payment.method}</div>
                        </div>
                        <button 
                          className="btn-view-sm"
                          onClick={() => {
                            const paymentToOpen = payments.find(p => p.id === payment.id);
                            if (paymentToOpen) {
                              openPaymentModal(paymentToOpen);
                            }
                            setShowNotifications(false);
                          }}
                        >
                          View
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Notifications List */}
                <div className="notifications-list">
                  {notifications.length === 0 && newPaymentsCount === 0 ? (
                    <p className="no-notifications">No new notifications</p>
                  ) : (
                    notifications.map(notification => (
                      <div 
                        key={notification.id} 
                        className={`notification-item ${notification.is_read ? 'read' : 'unread'}`}
                        onClick={() => markNotificationAsRead(notification.id)}
                      >
                        <div className="notification-icon">
                          {notification.type === 'payment' && '💰'}
                          {notification.type === 'subscription' && '👑'}
                          {notification.type === 'listing' && '🚗'}
                          {notification.type === 'warning' && '⚠️'}
                          {notification.type === 'info' && 'ℹ️'}
                        </div>
                        <div className="notification-content">
                          <p className="notification-title">{notification.title}</p>
                          <p className="notification-message">{notification.message}</p>
                          <small>{formatDate(notification.created_at)}</small>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
          
          <div className="admin-actions">
            <div className="quick-actions">
              <Link to="/admin/users" className="btn-action">
                👥 Users
              </Link>
              <Link to="/admin/listings" className="btn-action">
                🚗 Listings
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Dashboard Stats Cards - NOW SHOWING CORRECT TOTALS */}
      <div className="dashboard-stats-grid">
        {/* Total Users Card - This will now show 27 */}
        <div className="stat-card">
          <div className="stat-card-icon">👥</div>
          <div className="stat-card-content">
            <h3>{dashboardStats.totalUsers}</h3>
            <p>Total Users</p>
            <small>{dashboardStats.activeUsers} active, {dashboardStats.suspendedUsers} suspended, {dashboardStats.bannedUsers} banned</small>
          </div>
        </div>
        
        {/* Admins Card */}
        <div className="stat-card">
          <div className="stat-card-icon">👑</div>
          <div className="stat-card-content">
            <h3>{dashboardStats.totalAdmins}</h3>
            <p>Admins</p>
          </div>
        </div>
        
        {/* Regular Users Card */}
        <div className="stat-card">
          <div className="stat-card-icon">👤</div>
          <div className="stat-card-content">
            <h3>{dashboardStats.totalRegularUsers}</h3>
            <p>Regular Users</p>
          </div>
        </div>
        
        {/* Shop Users Card */}
        <div className="stat-card">
          <div className="stat-card-icon">🏪</div>
          <div className="stat-card-content">
            <h3>{dashboardStats.usersWithShop}</h3>
            <p>Shop Profiles</p>
          </div>
        </div>
        
        {/* Total Listings Card */}
        <div className="stat-card">
          <div className="stat-card-icon">🚗</div>
          <div className="stat-card-content">
            <h3>{dashboardStats.totalListings}</h3>
            <p>Total Listings</p>
            <small>{dashboardStats.carsCount} cars, {dashboardStats.housesCount} houses, {dashboardStats.othersCount} others</small>
          </div>
        </div>
        
        {/* Revenue Card */}
        <div className="stat-card">
          <div className="stat-card-icon">💰</div>
          <div className="stat-card-content">
            <h3>{dashboardStats.totalRevenue.toLocaleString()} Birr</h3>
            <p>Total Revenue</p>
            <small>{dashboardStats.verifiedPayments} verified payments</small>
          </div>
        </div>
      </div>

      <div className="admin-content">
        {/* Tabs for Payments/Subscriptions */}
        <div className="content-tabs">
          <button 
            className={`tab-btn ${activeTab === 'payments' ? 'active' : ''}`}
            onClick={() => setActiveTab('payments')}
          >
            💳 Payments
            {newPaymentsCount > 0 && (
              <span className="tab-badge">{newPaymentsCount}</span>
            )}
          </button>
          <button 
            className={`tab-btn ${activeTab === 'subscriptions' ? 'active' : ''}`}
            onClick={() => setActiveTab('subscriptions')}
          >
            👑 Subscriptions
          </button>
        </div>

        {/* Main Content Area */}
        <div className="content-area">
          <div className="content-main">
            {activeTab === 'payments' ? (
              /* PAYMENTS TAB */
              <div className="card">
                <div className="card-header">
                  <div className="card-title">
                    <h2>Payment Management</h2>
                    <p>Manage and verify user payments</p>
                    {realTimeUpdates.new_payments > 0 && (
                      <div className="new-payments-indicator">
                        <span className="new-payments-badge">{realTimeUpdates.new_payments} new</span>
                      </div>
                    )}
                  </div>
                  <div className="card-actions">
                    <button onClick={fetchAllData} className="btn btn-icon">
                      🔄
                    </button>
                    <button 
                      onClick={exportPaymentsToCSV}
                      className="btn btn-icon"
                    >
                      📥
                    </button>
                  </div>
                </div>

                {/* Filters */}
                <div className="card-filters">
                  <div className="filter-group">
                    <label>🔍 Status</label>
                    <select 
                      value={statusFilter} 
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="form-select"
                    >
                      <option value="all">All Status</option>
                      <option value="pending">Pending</option>
                      <option value="verified">Verified</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                  
                  <div className="filter-group">
                    <label>Method</label>
                    <select 
                      value={methodFilter} 
                      onChange={(e) => setMethodFilter(e.target.value)}
                      className="form-select"
                    >
                      <option value="all">All Methods</option>
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="mobile_money">Mobile Money</option>
                      <option value="cash">Cash</option>
                      <option value="credit_card">Credit Card</option>
                    </select>
                  </div>
                  
                  <div className="filter-group">
                    <label>Date</label>
                    <input
                      type="date"
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value)}
                      className="form-input"
                    />
                  </div>
                  
                  <div className="filter-group search-group">
                    <div className="search-wrapper">
                      🔍
                      <input
                        type="text"
                        placeholder="Search payments..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="search-input"
                        onKeyPress={(e) => e.key === 'Enter' && fetchAllData()}
                      />
                    </div>
                  </div>
                </div>

                {/* Payment Summary */}
                <div className="summary-cards">
                  <div className="summary-card">
                    <div className="summary-header pending">
                      <h4>Pending Payments</h4>
                    </div>
                    <div className="summary-content">
                      <div className="summary-value">{paymentTotals.pendingCount}</div>
                      <div className="summary-amount">{paymentTotals.pendingAmount.toFixed(2)} Birr</div>
                    </div>
                  </div>
                  
                  <div className="summary-card">
                    <div className="summary-header verified">
                      <h4>Verified Payments</h4>
                    </div>
                    <div className="summary-content">
                      <div className="summary-value">{paymentTotals.verifiedCount}</div>
                      <div className="summary-amount">{paymentTotals.verifiedAmount.toFixed(2)} Birr</div>
                    </div>
                  </div>
                  
                  <div className="summary-card">
                    <div className="summary-header rejected">
                      <h4>Rejected Payments</h4>
                    </div>
                    <div className="summary-content">
                      <div className="summary-value">{paymentTotals.rejectedCount}</div>
                    </div>
                  </div>
                  
                  <div className="summary-card">
                    <div className="summary-header balance">
                      <h4>Total Balance</h4>
                    </div>
                    <div className="summary-content">
                      <div className="summary-value">{totalUserBalance.toFixed(2)} Birr</div>
                      <div className="summary-users">{uniqueUserCount} users</div>
                    </div>
                  </div>
                </div>

                {/* Messages */}
                {error && (
                  <div className="alert alert-error">
                    <div className="alert-content">
                      <span>{error}</span>
                    </div>
                    <button onClick={() => setError('')} className="alert-close">
                      ✕
                    </button>
                  </div>
                )}
                
                {success && (
                  <div className="alert alert-success">
                    <div className="alert-content">
                      <span>{success}</span>
                    </div>
                    <button onClick={() => setSuccess('')} className="alert-close">
                      ✕
                    </button>
                  </div>
                )}

                {/* Payments Table */}
                <div className="table-container">
                  {loading ? (
                    <div className="loading-state">
                      <div className="loader"></div>
                      <p>Loading payments...</p>
                    </div>
                  ) : payments.length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-icon">💳</div>
                      <h3>No payments found</h3>
                      <p>No payments match your current filters</p>
                    </div>
                  ) : (
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>User</th>
                          <th>Amount</th>
                          <th>Method</th>
                          <th>Status</th>
                          <th>Date</th>
                          <th>Balance</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {payments.map((payment) => (
                          <tr key={payment.id} className={`data-row ${payment.status}`}>
                            <td className="cell-id">#{payment.id}</td>
                            <td className="cell-user">
                              <div className="user-avatar">
                                {payment.user_name?.charAt(0) || 'U'}
                              </div>
                              <div className="user-details">
                                <div className="user-name">{payment.user_name || `User #${payment.user_id}`}</div>
                                <div className="user-email">{payment.user_email || 'No email'}</div>
                              </div>
                            </td>
                            <td className="cell-amount">
                              <div className="amount-primary">{parseFloat(payment.amount || 0).toFixed(2)} Birr</div>
                              {payment.verified_amount && payment.verified_amount != payment.amount && (
                                <div className="amount-secondary">Verified: {parseFloat(payment.verified_amount).toFixed(2)}</div>
                              )}
                            </td>
                            <td className="cell-method">
                              <span className="method-tag">{payment.payment_method}</span>
                            </td>
                            <td className="cell-status">
                              {getStatusBadge(payment.status)}
                            </td>
                            <td className="cell-date">
                              <div className="date-primary">{new Date(payment.created_at).toLocaleDateString()}</div>
                              <div className="date-secondary">{new Date(payment.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                            </td>
                            <td className="cell-balance">
                              <span className={`balance-tag ${payment.balance > 0 ? 'positive' : 'neutral'}`}>
                                {parseFloat(payment.balance || 0).toFixed(2)} Birr
                              </span>
                            </td>
                            <td className="cell-actions">
                              <div className="action-buttons">
                                <button 
                                  onClick={() => openPaymentModal(payment)}
                                  className={`btn-action ${payment.status === 'pending' ? 'btn-primary' : 'btn-secondary'}`}
                                >
                                  {payment.status === 'pending' ? <>👁️ Verify</> : '👁️'}
                                </button>
                                {payment.screenshot_url && (
                                  <button 
                                    onClick={() => window.open(getScreenshotUrl(payment.screenshot_url), '_blank')}
                                    className="btn-action btn-icon"
                                    title="View Screenshot"
                                  >
                                    📷
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            ) : (
              <Subscription 
                dashboardStats={dashboardStats}
                realTimeUpdates={realTimeUpdates}
                API_BASE_URL={API_BASE_URL}
                user={user}
              />
            )}
          </div>

          {/* Sidebar */}
          <div className="content-sidebar">
            {/* Activity Log */}
            <div className="card sidebar-card">
              <div className="card-header">
                <h3>Recent Activity</h3>
                <button onClick={fetchAllData} className="btn btn-icon btn-sm">
                  🔄
                </button>
              </div>
              <div className="activity-list">
                {activityLogs.slice(0, 5).map(log => (
                  <div key={log.id} className="activity-item">
                    <div className="activity-icon">
                      {log.action === 'verify' && '✓'}
                      {log.action === 'reject' && '✗'}
                      {log.action === 'verify_subscription' && '👑'}
                    </div>
                    <div className="activity-content">
                      <p className="activity-text">{log.description}</p>
                      <div className="activity-meta">
                        <span className="activity-user">{log.admin_name || 'System'}</span>
                        <span className="activity-time">{new Date(log.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                      </div>
                    </div>
                  </div>
                ))}
                {activityLogs.length === 0 && (
                  <div className="empty-activity">
                    <p>No recent activity</p>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Stats */}
            <div className="card sidebar-card">
              <div className="card-header">
                <h3>{activeTab === 'payments' ? 'Payment Stats' : 'Subscription Stats'}</h3>
                📊
              </div>
              <div className="stats-list">
                {activeTab === 'payments' ? (
                  <>
                    <div className="stat-item">
                      <div className="stat-label">Pending Amount</div>
                      <div className="stat-value">{paymentTotals.pendingAmount.toFixed(2)} Birr</div>
                    </div>
                    <div className="stat-item">
                      <div className="stat-label">Verified Today</div>
                      <div className="stat-value">{dashboardStats.verified_today || 0}</div>
                    </div>
                    <div className="stat-item">
                      <div className="stat-label">Monthly Revenue</div>
                      <div className="stat-value">{(dashboardStats.monthly_revenue || 0).toFixed(2)} Birr</div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="stat-item">
                      <div className="stat-label">Active Subscriptions</div>
                      <div className="stat-value">{dashboardStats.activeSubscriptions || 0}</div>
                    </div>
                    <div className="stat-item">
                      <div className="stat-label">Pending Subscriptions</div>
                      <div className="stat-value">{dashboardStats.pendingSubscriptions || 0}</div>
                    </div>
                    <div className="stat-item">
                      <div className="stat-label">Monthly Revenue</div>
                      <div className="stat-value">{(dashboardStats.subscriptionRevenueMonth || 0).toFixed(2)} Birr</div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Real-time Status */}
            <div className="card sidebar-card">
              <div className="card-header">
                <h3>System Status</h3>
                <button 
                  className={`btn-status-indicator ${isPolling ? 'active' : 'inactive'}`}
                  onClick={togglePolling}
                  title={isPolling ? 'Real-time updates enabled' : 'Real-time updates disabled'}
                >
                  {isPolling ? '●' : '○'}
                </button>
              </div>
              <div className="status-list">
                <div className="status-item">
                  <div className="status-label">Real-time Updates</div>
                  <div className={`status-value ${isPolling ? 'online' : 'offline'}`}>
                    {isPolling ? 'ON' : 'OFF'}
                  </div>
                </div>
                <div className="status-item">
                  <div className="status-label">Last Check</div>
                  <div className="status-value">
                    {lastCheckTime ? new Date(lastCheckTime).toLocaleTimeString() : 'Never'}
                  </div>
                </div>
                <div className="status-item">
                  <div className="status-label">New {activeTab === 'payments' ? 'Payments' : 'Subscriptions'}</div>
                  <div className="status-value new-payments-count">
                    {activeTab === 'payments' ? newPaymentsCount : 0}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Details Modal */}
      {showModal && selectedPayment && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <h2>Payment Details</h2>
              <button onClick={closeModal} className="modal-close">
                ✕
              </button>
            </div>

            <div className="modal-content">
              <div className="payment-info">
                <div className="info-grid">
                  <div className="info-item">
                    <label>Payment ID</label>
                    <div className="info-value">#{selectedPayment.id}</div>
                  </div>
                  <div className="info-item">
                    <label>User</label>
                    <div className="info-value">{selectedPayment.user_name}</div>
                  </div>
                  <div className="info-item">
                    <label>Amount</label>
                    <div className="info-value amount">{selectedPayment.amount} Birr</div>
                  </div>
                  <div className="info-item">
                    <label>Method</label>
                    <div className="info-value tag">{selectedPayment.payment_method}</div>
                  </div>
                  <div className="info-item">
                    <label>Status</label>
                    <div className="info-value">
                      {getStatusBadge(selectedPayment.status)}
                    </div>
                  </div>
                  <div className="info-item">
                    <label>Date</label>
                    <div className="info-value">{formatDate(selectedPayment.created_at)}</div>
                  </div>
                </div>

                {/* Screenshot */}
                <div className="screenshot-section">
                  <h3>Screenshot</h3>
                  {selectedPayment.screenshot_url ? (
                    <div className="screenshot-container">
                      <img 
                        src={getScreenshotUrl(selectedPayment.screenshot_url)}
                        alt="Payment screenshot"
                        className="screenshot-image"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = 'https://via.placeholder.com/400x300?text=No+Image';
                        }}
                      />
                    </div>
                  ) : (
                    <div className="no-screenshot">
                      📷
                      <p>No screenshot provided</p>
                    </div>
                  )}
                </div>

                {/* Verification Form */}
                {selectedPayment.status === 'pending' && (
                  <div className="verification-form">
                    <h3>Verification</h3>
                    <div className="form-group">
                      <label>Verified Amount (Birr)</label>
                      <input
                        type="number"
                        value={verifiedAmount}
                        onChange={(e) => setVerifiedAmount(e.target.value)}
                        className="form-input"
                        placeholder="Enter actual amount"
                        disabled={processing}
                        min="0"
                        step="0.01"
                      />
                    </div>
                    <div className="form-group">
                      <label>Admin Notes</label>
                      <textarea
                        id="adminNotes"
                        className="form-textarea"
                        placeholder="Add notes about this payment..."
                        rows="3"
                        disabled={processing}
                      />
                    </div>
                    <div className="form-group">
                      <label>Rejection Reason (if rejecting)</label>
                      <textarea
                        id="rejectionReason"
                        className="form-textarea"
                        placeholder="Enter reason for rejection..."
                        rows="2"
                        disabled={processing}
                      />
                    </div>
                    <div className="modal-actions">
                      <button
                        onClick={handleVerifyPayment}
                        className="btn btn-success"
                        disabled={processing || !verifiedAmount || parseFloat(verifiedAmount) <= 0}
                      >
                        {processing ? 'Processing...' : <>✓ Verify Payment</>}
                      </button>
                      <button
                        onClick={handleRejectPayment}
                        className="btn btn-danger"
                        disabled={processing}
                      >
                        ✗ Reject Payment
                      </button>
                      <button
                        onClick={closeModal}
                        className="btn btn-secondary"
                        disabled={processing}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPayments;