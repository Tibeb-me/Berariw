import React, { useState, useEffect, useContext, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import './AdminUsers.css';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const [userToBlock, setUserToBlock] = useState(null);
  const [blockStatus, setBlockStatus] = useState('blocked');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsersCount, setTotalUsersCount] = useState(0);
  const [itemsPerPage] = useState(20);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [sortField, setSortField] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');
  const [showFilters, setShowFilters] = useState(!isMobile);
  const navigate = useNavigate();
  
  const { user, isAdmin, loading: authLoading } = useContext(AuthContext);

  // Detect screen size changes
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
      if (window.innerWidth >= 768) {
        setShowFilters(true);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery !== '') {
        fetchUsers();
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery]);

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
    
    fetchUsers();
  }, [statusFilter, refreshTrigger, user, isAdmin, authLoading, navigate, currentPage, sortField, sortOrder]);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      if (statusFilter !== 'all') params.append('status', statusFilter);
      params.append('page', currentPage);
      params.append('limit', itemsPerPage);
      params.append('sort', sortField);
      params.append('order', sortOrder);
      
      if (user && user.id) {
        params.append('admin_id', user.id);
      }
      
      const queryString = params.toString();
      const url = `https://berariw.negattech.com/api/admin_users.php${queryString ? '?' + queryString : ''}`;
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.success) {
        setUsers(data.users || []);
        
        // Get total count from API response
        if (data.total !== undefined) {
          setTotalUsersCount(data.total);
        } else if (data.pagination && data.pagination.total !== undefined) {
          setTotalUsersCount(data.pagination.total);
          setTotalPages(data.pagination.pages || 1);
        } else {
          setTotalUsersCount(data.users?.length || 0);
          setTotalPages(Math.ceil((data.users?.length || 0) / itemsPerPage));
        }
        
        if (data.pagination) {
          setTotalPages(data.pagination.pages || 1);
        } else {
          setTotalPages(Math.ceil((data.total || data.users?.length || 0) / itemsPerPage));
        }
      } else {
        setError(data.message || 'Failed to fetch users');
        setUsers([]);
        setTotalUsersCount(0);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      setError('Failed to load users. Please check your connection and try again.');
      setUsers([]);
      setTotalUsersCount(0);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, statusFilter, currentPage, itemsPerPage, sortField, sortOrder, user]);

  const openUserModal = (user) => {
    setSelectedUser(user);
    setShowUserModal(true);
    setError('');
    setSuccess('');
  };

  const closeUserModal = () => {
    setShowUserModal(false);
    setSelectedUser(null);
    setProcessing(false);
  };

  const openBlockModal = (userId, username, status = 'blocked') => {
    setUserToBlock({ id: userId, username });
    setBlockStatus(status);
    setBlockReason('');
    setShowBlockModal(true);
  };

  const closeBlockModal = () => {
    setShowBlockModal(false);
    setUserToBlock(null);
    setBlockReason('');
  };

  const handleUserStatusChange = async (userId, newStatus, adminNote = '') => {
    if (['blocked', 'suspended'].includes(newStatus)) {
      openBlockModal(userId, users.find(u => u.id === userId)?.username, newStatus);
      return;
    }

    if (!window.confirm(`Are you sure you want to change this user's status to "${newStatus}"?`)) {
      return;
    }

    await updateUserStatus(userId, newStatus, '');
  };

  const handleBlockUser = async () => {
    if (!blockReason.trim()) {
      setError('Please provide a reason for blocking this user');
      return;
    }

    setProcessing(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('https://berariw.negattech.com/api/update_user_status.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: userToBlock.id,
          status: blockStatus,
          admin_id: user.id,
          admin_note: blockReason.trim()
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(`User ${blockStatus === 'blocked' ? 'blocked' : 'suspended'} successfully!`);
        setRefreshTrigger(prev => prev + 1);
        
        if (selectedUser && selectedUser.id === userToBlock.id) {
          setSelectedUser(prev => ({
            ...prev,
            status: blockStatus,
            role: data.new_role || prev.role
          }));
        }
        
        setTimeout(() => {
          setSuccess('');
        }, 3000);
        
        closeBlockModal();
      } else {
        setError(data.message || 'Failed to update user status');
      }
    } catch (error) {
      console.error('Error updating user status:', error);
      setError('Failed to update user status. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const updateUserStatus = async (userId, newStatus, adminNote = '') => {
    setProcessing(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('https://berariw.negattech.com/api/update_user_status.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: userId,
          status: newStatus,
          admin_id: user.id,
          admin_note: adminNote
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(`User status updated to ${newStatus} successfully!`);
        setRefreshTrigger(prev => prev + 1);
        
        if (selectedUser && selectedUser.id === userId) {
          setSelectedUser(prev => ({
            ...prev,
            status: newStatus,
            role: data.new_role || prev.role
          }));
        }
        
        setTimeout(() => {
          setSuccess('');
        }, 3000);
      } else {
        setError(data.message || 'Failed to update user status');
      }
    } catch (error) {
      console.error('Error updating user status:', error);
      setError('Failed to update user status. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (e) {
      return dateString;
    }
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return dateString;
    }
  };

  const formatBalance = (balance) => {
    const amount = parseFloat(balance || 0);
    return amount.toLocaleString('en-ET', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  const getStatusBadge = (status, role) => {
    const userStatus = status || role || 'user';
    
    switch(userStatus.toLowerCase()) {
      case 'admin':
        return <span className="badge badge-admin">👑 Admin</span>;
      case 'active':
      case 'user':
        return <span className="badge badge-success">✓ Active</span>;
      case 'inactive':
        return <span className="badge badge-warning">⏸️ Inactive</span>;
      case 'blocked':
        return <span className="badge badge-danger">🚫 Blocked</span>;
      case 'suspended':
        return <span className="badge badge-secondary">⚠️ Suspended</span>;
      default:
        return <span className="badge badge-light">{userStatus}</span>;
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchUsers();
  };

  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setCurrentPage(1);
    setSortField('created_at');
    setSortOrder('desc');
  };

  const exportUsers = () => {
    const csvContent = [
      ['ID', 'Username', 'Email', 'Phone', 'Balance', 'Role', 'Status', 'Listings', 'Payments', 'Joined Date'],
      ...users.map(u => [
        u.id,
        u.username,
        u.email,
        u.phone,
        formatBalance(u.balance),
        u.role,
        u.status || u.role,
        u.total_listings || 0,
        u.total_payments || 0,
        formatDate(u.created_at)
      ])
    ].map(row => row.join(',')).join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `users_export_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    setSuccess('Users exported successfully!');
    setTimeout(() => setSuccess(''), 3000);
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
    setCurrentPage(1);
  };

  const getSortIcon = (field) => {
    if (sortField !== field) return '↕️';
    return sortOrder === 'asc' ? '↑' : '↓';
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getStatusOptions = (currentRole) => {
    if (currentRole === 'admin') {
      return [
        { value: 'user', label: '👤 Remove Admin', icon: '👤' }
      ];
    }
    
    return [
      { value: 'admin', label: '👑 Make Admin', icon: '👑' },
      { value: 'active', label: '✓ Activate', icon: '✓' },
      { value: 'inactive', label: '⏸️ Inactivate', icon: '⏸️' },
      { value: 'blocked', label: '🚫 Block User', icon: '🚫', requiresNote: true },
      { value: 'suspended', label: '⚠️ Suspend User', icon: '⚠️', requiresNote: true }
    ];
  };

  if (authLoading) {
    return (
      <div className="admin-container">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading admin panel...</p>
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
          <button onClick={() => navigate('/')} className="btn btn-primary">
            Go to Home
          </button>
        </div>
      </div>
    );
  }

  // Calculate statistics from actual data
  const adminUsers = users.filter(u => u.role === 'admin').length;
  const regularUsers = users.filter(u => u.role === 'user').length;
  const totalBalance = users.reduce((sum, u) => sum + parseFloat(u.balance || 0), 0);
  const totalListings = users.reduce((sum, u) => sum + (parseInt(u.total_listings) || 0), 0);
  const blockedUsers = users.filter(u => u.status === 'blocked' || u.role === 'blocked').length;
  const activeUsers = users.filter(u => u.status === 'active' || (u.role === 'user' && u.status !== 'blocked' && u.status !== 'suspended')).length;

  return (
    <div className="admin-container scrollable-container">
      {/* Fixed Header */}
      <header className="admin-header fixed-header">
        <div className="header-left">
          <h1>👥 User Management</h1>
          <p className="admin-subtitle">
            Welcome, {user.name || user.username} • Admin Dashboard
          </p>
        </div>
        <div className="header-right">
          <div className="admin-nav">
            <Link to="/admin/payments" className="nav-link">
              💳 Payments
            </Link>
            <Link to="/admin/listings" className="nav-link">
              🚗 Listings
            </Link>
            <Link to="/admin/support" className="nav-link">
              💬 Support
            </Link>
            <button onClick={() => navigate('/admin')} className="btn-back">
              ← Dashboard
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable Main Content */}
      <div className="admin-content scrollable-content">
        {/* Mobile Toggle Filters */}
        {isMobile && (
          <button 
            className="mobile-filter-toggle"
            onClick={() => setShowFilters(!showFilters)}
          >
            {showFilters ? '▲ Hide Filters' : '▼ Show Filters'}
          </button>
        )}

        {/* Filters Card */}
        {showFilters && (
          <div className="filter-card">
            <div className="filter-header">
              <h3>Filters & Search</h3>
              <div className="filter-actions">
                <button onClick={clearFilters} className="btn-clear">
                  Clear All
                </button>
                <button onClick={exportUsers} className="btn-export">
                  📊 Export CSV
                </button>
              </div>
            </div>
            
            <form onSubmit={handleSearch} className="filter-form">
              <div className="filter-grid">
                <div className="filter-group">
                  <label>Status Filter</label>
                  <select 
                    value={statusFilter} 
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="form-select"
                  >
                    <option value="all">All Users</option>
                    <option value="user">Regular Users</option>
                    <option value="admin">Administrators</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="blocked">Blocked</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
                
                <div className="filter-group search-group">
                  <label>Search Users</label>
                  <div className="search-input-group">
                    <input
                      type="text"
                      placeholder="Search by ID, username, email, phone..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="search-input"
                      onKeyPress={(e) => e.key === 'Enter' && handleSearch(e)}
                    />
                    <button 
                      type="button" 
                      onClick={handleSearch}
                      className="btn-search"
                      disabled={loading}
                    >
                      {loading ? '...' : '🔍'}
                    </button>
                  </div>
                </div>
                
                <div className="filter-group">
                  <label>Sort By</label>
                  <div className="sort-buttons">
                    <button 
                      type="button"
                      className={`sort-btn ${sortField === 'created_at' ? 'active' : ''}`}
                      onClick={() => handleSort('created_at')}
                    >
                      Date {getSortIcon('created_at')}
                    </button>
                    <button 
                      type="button"
                      className={`sort-btn ${sortField === 'balance' ? 'active' : ''}`}
                      onClick={() => handleSort('balance')}
                    >
                      Balance {getSortIcon('balance')}
                    </button>
                    <button 
                      type="button"
                      className={`sort-btn ${sortField === 'username' ? 'active' : ''}`}
                      onClick={() => handleSort('username')}
                    >
                      Name {getSortIcon('username')}
                    </button>
                  </div>
                </div>
                
                <div className="filter-group">
                  <label>Actions</label>
                  <div className="action-buttons">
                    <button 
                      type="button" 
                      onClick={fetchUsers}
                      className="btn-refresh"
                      disabled={loading}
                    >
                      {loading ? '↻ Loading...' : '↻ Refresh'}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Messages */}
        {error && (
          <div className="alert alert-error sticky-alert">
            <div className="alert-content">
              <span className="alert-icon">⚠️</span>
              <span>{error}</span>
            </div>
            <button onClick={() => setError('')} className="btn-close">×</button>
          </div>
        )}
        
        {success && (
          <div className="alert alert-success sticky-alert">
            <div className="alert-content">
              <span className="alert-icon">✓</span>
              <span>{success}</span>
            </div>
            <button onClick={() => setSuccess('')} className="btn-close">×</button>
          </div>
        )}

        {/* Stats Summary - TOTAL USERS NOW SHOWS CORRECT COUNT FROM DATABASE */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon user-icon">👥</div>
            <div className="stat-info">
              <h3>{totalUsersCount}</h3>
              <p>Total Users</p>
              <small>All registered users</small>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon admin-icon">👑</div>
            <div className="stat-info">
              <h3>{adminUsers}</h3>
              <p>Admins</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon user-icon">👤</div>
            <div className="stat-info">
              <h3>{regularUsers}</h3>
              <p>Regular Users</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon listing-icon">🚗</div>
            <div className="stat-info">
              <h3>{totalListings}</h3>
              <p>Total Listings</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon balance-icon">💰</div>
            <div className="stat-info">
              <h3>{formatBalance(totalBalance)} Birr</h3>
              <p>Total Balance</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon active-icon">✓</div>
            <div className="stat-info">
              <h3>{activeUsers}</h3>
              <p>Active Users</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon blocked-icon">🚫</div>
            <div className="stat-info">
              <h3>{blockedUsers}</h3>
              <p>Blocked/Suspended</p>
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div className="table-card table-scrollable">
          <div className="table-header">
            <div className="table-title">
              <h3>Users List</h3>
              <div className="table-info">
                <span className="page-info">
                  Page {currentPage} of {totalPages}
                </span>
                <span className="total-info">
                  Total: {totalUsersCount} users
                </span>
                <span className="displayed-info">
                  Showing: {users.length} users
                </span>
              </div>
            </div>
            <div className="table-actions">
              <span className="user-count">
                {loading ? 'Loading...' : `${users.length} of ${totalUsersCount} users shown`}
              </span>
            </div>
          </div>
          
          <div className="table-responsive table-scrollable-inner">
            {loading ? (
              <div className="loading-state">
                <div className="spinner"></div>
                <p>Loading users...</p>
              </div>
            ) : users.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">👥</div>
                <h4>No users found</h4>
                <p>Try changing your search or filters</p>
                <button onClick={clearFilters} className="btn-primary">
                  Clear Filters
                </button>
              </div>
            ) : (
              <>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th onClick={() => handleSort('id')} className="sortable">
                        ID {getSortIcon('id')}
                      </th>
                      <th onClick={() => handleSort('username')} className="sortable">
                        User {getSortIcon('username')}
                      </th>
                      {!isMobile && <th>Contact</th>}
                      <th onClick={() => handleSort('balance')} className="sortable">
                        Balance {getSortIcon('balance')}
                      </th>
                      {!isMobile && <th>Stats</th>}
                      <th>Role/Status</th>
                      <th onClick={() => handleSort('created_at')} className="sortable">
                        Joined {getSortIcon('created_at')}
                      </th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((userItem) => (
                      <tr key={userItem.id} className={`user-row ${userItem.role === 'admin' ? 'admin-row' : ''}`}>
                        <td className="user-id">
                          <span className="id-badge">#{userItem.id}</span>
                        </td>
                        <td className="user-details">
                          <div className="user-name">
                            <strong>{userItem.username}</strong>
                            <span className="user-type">{userItem.user_type || 'buyer'}</span>
                          </div>
                          {isMobile && (
                            <div className="mobile-contact">
                              <div className="contact-email">
                                <a href={`mailto:${userItem.email}`}>{userItem.email}</a>
                              </div>
                              {userItem.phone && userItem.phone !== 'No phone' && (
                                <div className="contact-phone">
                                  <a href={`tel:${userItem.phone}`}>{userItem.phone}</a>
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                        {!isMobile && (
                          <td className="contact-info">
                            <div className="contact-email">
                              <a href={`mailto:${userItem.email}`}>{userItem.email}</a>
                            </div>
                            <div className="contact-phone">
                              {userItem.phone && userItem.phone !== 'No phone' ? (
                                <a href={`tel:${userItem.phone}`}>{userItem.phone}</a>
                              ) : (
                                <span className="no-phone">No phone</span>
                              )}
                            </div>
                          </td>
                        )}
                        <td className="balance-cell">
                          <div className={`balance-amount ${userItem.balance > 0 ? 'positive' : 'zero'}`}>
                            {formatBalance(userItem.balance)} Birr
                          </div>
                        </td>
                        {!isMobile && (
                          <td className="stats-cell">
                            <div className="stats-icons">
                              <span className="stat-icon" title="Listings">🚗 {userItem.total_listings || 0}</span>
                              <span className="stat-icon" title="Payments">💳 {userItem.total_payments || 0}</span>
                              <span className="stat-icon" title="Photos">📸 {userItem.total_photos || 0}</span>
                              <span className="stat-icon" title="Favorites">❤️ {userItem.total_favorites || 0}</span>
                            </div>
                          </td>
                        )}
                        <td className="role-cell">
                          {getStatusBadge(userItem.status, userItem.role)}
                        </td>
                        <td className="joined-cell">
                          <div className="date-text">
                            {formatDate(userItem.created_at)}
                          </div>
                        </td>
                        <td className="actions-cell">
                          <div className="action-buttons">
                            <button 
                              onClick={() => openUserModal(userItem)}
                              className="btn-view"
                              title="View Details"
                            >
                              {isMobile ? '👁️' : '👁️ View'}
                            </button>
                            <div className="dropdown">
                              <button className="btn-more">{isMobile ? '⋯' : '⋮'}</button>
                              <div className="dropdown-content">
                                {getStatusOptions(userItem.role).map((option) => (
                                  <button 
                                    key={option.value}
                                    onClick={() => {
                                      if (option.requiresNote) {
                                        openBlockModal(userItem.id, userItem.username, option.value);
                                      } else {
                                        handleUserStatusChange(userItem.id, option.value);
                                      }
                                    }}
                                    disabled={processing}
                                    className={`status-option ${option.value}`}
                                  >
                                    <span className="option-icon">{option.icon}</span>
                                    {option.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="pagination">
                    <button 
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1 || loading}
                      className="pagination-btn prev"
                    >
                      ← Previous
                    </button>
                    
                    <div className="page-numbers">
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let pageNum;
                        if (totalPages <= 5) {
                          pageNum = i + 1;
                        } else if (currentPage <= 3) {
                          pageNum = i + 1;
                        } else if (currentPage >= totalPages - 2) {
                          pageNum = totalPages - 4 + i;
                        } else {
                          pageNum = currentPage - 2 + i;
                        }
                        
                        return (
                          <button
                            key={pageNum}
                            onClick={() => handlePageChange(pageNum)}
                            className={`page-btn ${currentPage === pageNum ? 'active' : ''}`}
                            disabled={loading}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                    </div>
                    
                    <button 
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages || loading}
                      className="pagination-btn next"
                    >
                      Next →
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* User Details Modal */}
      {showUserModal && selectedUser && (
        <div className="modal-overlay">
          <div className="modal-container modal-scrollable">
            <div className="modal-header sticky-modal-header">
              <h2>
                <span className="user-avatar">👤</span>
                User Details
              </h2>
              <button 
                onClick={closeUserModal} 
                className="btn-close-modal"
                disabled={processing}
              >
                ×
              </button>
            </div>

            <div className="modal-body modal-scrollable-content">
              <div className="user-profile">
                <div className="profile-header">
                  <div className="avatar-large">
                    {selectedUser.profile_pic ? (
                      <img src={`https://berariw.negattech.com/uploads/${selectedUser.profile_pic}`} alt={selectedUser.username} />
                    ) : (
                      '👤'
                    )}
                  </div>
                  <div className="profile-info">
                    <h3>{selectedUser.username}</h3>
                    <p className="user-id">ID: #{selectedUser.id}</p>
                    <div className="profile-status">
                      {getStatusBadge(selectedUser.status, selectedUser.role)}
                      <span className="user-type-badge">{selectedUser.user_type}</span>
                    </div>
                  </div>
                </div>

                <div className="info-tabs">
                  <div className="tab-content">
                    {/* Basic Info */}
                    <div className="info-section">
                      <h4>📋 Basic Information</h4>
                      <div className="info-grid">
                        <div className="info-item">
                          <label>Username:</label>
                          <span>{selectedUser.username}</span>
                        </div>
                        <div className="info-item">
                          <label>Email:</label>
                          <span>
                            <a href={`mailto:${selectedUser.email}`}>{selectedUser.email}</a>
                          </span>
                        </div>
                        <div className="info-item">
                          <label>Phone:</label>
                          <span>
                            {selectedUser.phone && selectedUser.phone !== 'No phone' ? 
                             <a href={`tel:${selectedUser.phone}`}>{selectedUser.phone}</a> : 
                             'No phone'}
                          </span>
                        </div>
                        <div className="info-item">
                          <label>Joined:</label>
                          <span>{formatDateTime(selectedUser.created_at)}</span>
                        </div>
                        <div className="info-item">
                          <label>Last Login:</label>
                          <span>{formatDateTime(selectedUser.last_login) || 'Never'}</span>
                        </div>
                        <div className="info-item">
                          <label>Account Balance:</label>
                          <span className="highlight">{formatBalance(selectedUser.balance)} Birr</span>
                        </div>
                        <div className="info-item">
                          <label>User Type:</label>
                          <span>{selectedUser.user_type || 'buyer'}</span>
                        </div>
                        {selectedUser.has_shop_profile && (
                          <div className="info-item">
                            <label>Shop Profile:</label>
                            <span className="badge-success">✓ Has Shop</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Statistics */}
                    <div className="info-section">
                      <h4>📊 Statistics</h4>
                      <div className="stats-grid-modal">
                        <div className="stat-card-modal">
                          <div className="stat-icon-modal">🚗</div>
                          <div className="stat-info-modal">
                            <div className="stat-number">{selectedUser.total_listings || 0}</div>
                            <div className="stat-label">Car Listings</div>
                          </div>
                        </div>
                        <div className="stat-card-modal">
                          <div className="stat-icon-modal">💳</div>
                          <div className="stat-info-modal">
                            <div className="stat-number">{selectedUser.total_payments || 0}</div>
                            <div className="stat-label">Payments</div>
                          </div>
                        </div>
                        <div className="stat-card-modal">
                          <div className="stat-icon-modal">✓</div>
                          <div className="stat-info-modal">
                            <div className="stat-number">{selectedUser.verified_payments || 0}</div>
                            <div className="stat-label">Verified</div>
                          </div>
                        </div>
                        <div className="stat-card-modal">
                          <div className="stat-icon-modal">⭐</div>
                          <div className="stat-info-modal">
                            <div className="stat-number">{selectedUser.featured_listings || 0}</div>
                            <div className="stat-label">Featured</div>
                          </div>
                        </div>
                        <div className="stat-card-modal">
                          <div className="stat-icon-modal">📸</div>
                          <div className="stat-info-modal">
                            <div className="stat-number">{selectedUser.total_photos || 0}</div>
                            <div className="stat-label">Photos</div>
                          </div>
                        </div>
                        <div className="stat-card-modal">
                          <div className="stat-icon-modal">❤️</div>
                          <div className="stat-info-modal">
                            <div className="stat-number">{selectedUser.total_favorites || 0}</div>
                            <div className="stat-label">Favorites</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Bio/Description */}
                    {selectedUser.bio && (
                      <div className="info-section">
                        <h4>📝 Bio / Description</h4>
                        <div className="bio-content">
                          {selectedUser.bio}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="modal-actions sticky-modal-footer">
                  <div className="action-group">
                    <h4>Manage User</h4>
                    <div className="status-buttons">
                      {getStatusOptions(selectedUser.role).map((option) => (
                        <button
                          key={option.value}
                          onClick={() => {
                            if (option.requiresNote) {
                              closeUserModal();
                              setTimeout(() => {
                                openBlockModal(selectedUser.id, selectedUser.username, option.value);
                              }, 100);
                            } else {
                              handleUserStatusChange(selectedUser.id, option.value);
                            }
                          }}
                          className={`btn-status btn-${option.value}`}
                          disabled={processing}
                        >
                          <span className="btn-icon">{option.icon}</span>
                          {isMobile ? option.label.split(' ')[0] : option.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="action-buttons-bottom">
                    <button
                      onClick={() => {
                        const info = `User ID: ${selectedUser.id}\nUsername: ${selectedUser.username}\nEmail: ${selectedUser.email}\nPhone: ${selectedUser.phone}\nBalance: ${formatBalance(selectedUser.balance)} Birr`;
                        navigator.clipboard.writeText(info);
                        setSuccess('User info copied to clipboard!');
                        setTimeout(() => setSuccess(''), 2000);
                      }}
                      className="btn-secondary"
                    >
                      📋 Copy Info
                    </button>
                    <button
                      onClick={closeUserModal}
                      className="btn-close"
                      disabled={processing}
                    >
                      {processing ? 'Processing...' : 'Close'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Block User Modal */}
      {showBlockModal && userToBlock && (
        <div className="modal-overlay">
          <div className="modal-container block-modal">
            <div className="modal-header">
              <h2>
                {blockStatus === 'blocked' ? '🚫 Block User' : '⚠️ Suspend User'}
              </h2>
              <button 
                onClick={closeBlockModal} 
                className="btn-close-modal"
                disabled={processing}
              >
                ×
              </button>
            </div>

            <div className="modal-body">
              <div className="block-modal-content">
                <div className="user-info">
                  <div className="user-avatar-small">👤</div>
                  <div className="user-details-small">
                    <h4>{userToBlock.username}</h4>
                    <p className="user-id">ID: #{userToBlock.id}</p>
                  </div>
                </div>
                
                <div className="form-group">
                  <label htmlFor="blockReason">
                    {blockStatus === 'blocked' 
                      ? 'Reason for blocking this user:' 
                      : 'Reason for suspending this user:'}
                    <span className="required">*</span>
                  </label>
                  <textarea
                    id="blockReason"
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    placeholder={`Enter the reason for ${blockStatus === 'blocked' ? 'blocking' : 'suspending'} this user...`}
                    rows={4}
                    disabled={processing}
                    className="reason-textarea"
                  />
                  <div className="char-count">
                    {blockReason.length}/500 characters
                  </div>
                </div>
                
                <div className="form-group">
                  <label>Action Summary:</label>
                  <div className="action-summary">
                    <div className="summary-item">
                      <span>User:</span>
                      <strong>{userToBlock.username}</strong>
                    </div>
                    <div className="summary-item">
                      <span>Action:</span>
                      <strong className={blockStatus === 'blocked' ? 'text-danger' : 'text-warning'}>
                        {blockStatus === 'blocked' ? 'Block User' : 'Suspend User'}
                      </strong>
                    </div>
                    <div className="summary-item">
                      <span>By Admin:</span>
                      <strong>{user.name || user.username}</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                onClick={closeBlockModal}
                className="btn-secondary"
                disabled={processing}
              >
                Cancel
              </button>
              <button
                onClick={handleBlockUser}
                className={`btn-primary ${blockStatus === 'blocked' ? 'btn-danger' : 'btn-warning'}`}
                disabled={processing || !blockReason.trim()}
              >
                {processing ? 'Processing...' : blockStatus === 'blocked' ? '🚫 Block User' : '⚠️ Suspend User'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;