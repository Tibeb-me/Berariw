import React, { useState, useEffect } from 'react';

const Subscription = ({ dashboardStats, realTimeUpdates, API_BASE_URL, user }) => {
  const [subscriptions, setSubscriptions] = useState([]);
  const [subscriptionsLoading, setSubscriptionsLoading] = useState(false);
  const [selectedSubscription, setSelectedSubscription] = useState(null);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [subscriptionStatusFilter, setSubscriptionStatusFilter] = useState('all');
  const [subscriptionSearchQuery, setSubscriptionSearchQuery] = useState('');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [apiEndpoint, setApiEndpoint] = useState('admin_subscriptions.php');

  // Consolidated API call function for subscriptions
  const callSubscriptionAPI = async (action, data = null, method = 'GET') => {
    try {
      let url = `${API_BASE_URL}/${apiEndpoint}?action=${action}`;
      
      if (method === 'GET' && data) {
        const params = new URLSearchParams(data).toString();
        url += `&${params}`;
      }

      const options = {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include'
      };

      if (method === 'POST' && data) {
        options.body = JSON.stringify(data);
      }

      console.log(`Subscription API Call: ${method} ${url}`, data || 'No data');

      const response = await fetch(url, options);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      // Check if response is CSV export
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('text/csv')) {
        return { success: true, isCSV: true };
      }
      
      const result = await response.json();
      console.log(`Subscription API Response for ${action}:`, result);
      return result;
    } catch (error) {
      console.error(`Subscription API Error (${action}):`, error);
      throw error;
    }
  };

  useEffect(() => {
    fetchSubscriptions();
  }, [subscriptionStatusFilter, subscriptionSearchQuery]);

  const fetchSubscriptions = async () => {
    try {
      setSubscriptionsLoading(true);
      setError('');
      
      const params = {
        status: subscriptionStatusFilter !== 'all' ? subscriptionStatusFilter : null,
        search: subscriptionSearchQuery,
        limit: 50
      };

      // Filter out null values
      const filteredParams = Object.fromEntries(
        Object.entries(params).filter(([_, value]) => value !== null)
      );

      const data = await callSubscriptionAPI('get_subscriptions', filteredParams);
      
      if (data.success) {
        setSubscriptions(data.subscriptions || []);
      } else {
        setError(data.message || 'Failed to fetch subscriptions');
      }
    } catch (error) {
      console.error('Error fetching subscriptions:', error);
      setError('Failed to load subscriptions. Please check console for details.');
    } finally {
      setSubscriptionsLoading(false);
    }
  };

  const openSubscriptionModal = (subscription) => {
    setSelectedSubscription(subscription);
    setShowSubscriptionModal(true);
    setError('');
    setSuccess('');
  };

  const closeSubscriptionModal = () => {
    setShowSubscriptionModal(false);
    setSelectedSubscription(null);
    setProcessing(false);
  };

  const getScreenshotUrl = (screenshotUrl) => {
    if (!screenshotUrl) return null;
    
    let cleanUrl = screenshotUrl;
    cleanUrl = cleanUrl.replace(/^uploads\//, '');
    cleanUrl = cleanUrl.replace(/^payments\//, '');
    
    return `${API_BASE_URL.replace('/api', '')}/uploads/payments/${cleanUrl}`;
  };

  const handleVerifySubscription = async () => {
    if (!selectedSubscription) return;

    if (!window.confirm('Are you sure you want to verify and activate this subscription?')) {
      return;
    }

    setProcessing(true);
    setError('');
    setSuccess('');

    try {
      const adminNotes = document.getElementById('subscriptionAdminNotes')?.value || '';
      const data = await callSubscriptionAPI('verify_subscription', {
        transaction_id: selectedSubscription.transaction_id,
        admin_id: user.id,
        admin_notes: adminNotes
      }, 'POST');

      if (data.success) {
        setSuccess('Subscription verified and activated successfully!');
        fetchSubscriptions(); // Refresh the list
        setTimeout(() => {
          closeSubscriptionModal();
        }, 2000);
      } else {
        setError(data.message || 'Failed to verify subscription');
      }
    } catch (error) {
      console.error('Error verifying subscription:', error);
      setError('Failed to verify subscription. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const handleRejectSubscription = async () => {
    if (!selectedSubscription) return;

    if (!window.confirm('Are you sure you want to reject this subscription? This action cannot be undone.')) {
      return;
    }

    setProcessing(true);
    setError('');
    setSuccess('');

    try {
      const rejectionReason = document.getElementById('subscriptionRejectionReason')?.value || 'Subscription rejected by admin';
      const data = await callSubscriptionAPI('reject_subscription', {
        subscription_id: selectedSubscription.id,
        rejection_reason: rejectionReason,
        admin_id: user.id
      }, 'POST');

      if (data.success) {
        setSuccess('Subscription rejected successfully!');
        fetchSubscriptions(); // Refresh the list
        setTimeout(() => {
          closeSubscriptionModal();
        }, 2000);
      } else {
        setError(data.message || 'Failed to reject subscription');
      }
    } catch (error) {
      console.error('Error rejecting subscription:', error);
      setError('Failed to reject subscription. Please try again.');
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

  const formatRemainingDays = (endDate) => {
    if (!endDate) return 'N/A';
    const end = new Date(endDate);
    const now = new Date();
    const diffTime = end - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? `${diffDays} days` : 'Expired';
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

  const calculateSubscriptionTotals = () => {
    let activeCount = 0;
    let pendingCount = 0;
    let expiredCount = 0;
    let cancelledCount = 0;
    let totalRevenue = 0;
    let activeRevenue = 0;

    subscriptions.forEach(subscription => {
      if (subscription.status === 'active') {
        activeCount++;
        activeRevenue += parseFloat(subscription.amount || 0);
      } else if (subscription.status === 'pending') {
        pendingCount++;
      } else if (subscription.status === 'expired') {
        expiredCount++;
      } else if (subscription.status === 'cancelled') {
        cancelledCount++;
      }
      totalRevenue += parseFloat(subscription.amount || 0);
    });

    return { 
      activeCount, 
      pendingCount, 
      expiredCount, 
      cancelledCount,
      totalRevenue,
      activeRevenue
    };
  };

  const exportSubscriptionsToCSV = () => {
    const params = {
      status: subscriptionStatusFilter !== 'all' ? subscriptionStatusFilter : null,
      search: subscriptionSearchQuery
    };

    // Filter out null values
    const filteredParams = Object.fromEntries(
      Object.entries(params).filter(([_, value]) => value !== null)
    );

    const queryString = new URLSearchParams(filteredParams).toString();
    const exportUrl = `${API_BASE_URL}/${apiEndpoint}?action=export_subscriptions&${queryString}`;
    window.open(exportUrl, '_blank');
  };

  const subscriptionTotals = calculateSubscriptionTotals();

  // Debug switcher (can be removed in production)
  const toggleApiEndpoint = () => {
    setApiEndpoint(prev => prev === 'admin_subscriptions.php' ? 'admin_payments.php' : 'admin_subscriptions.php');
    setSuccess(`Switched to ${apiEndpoint === 'admin_subscriptions.php' ? 'admin_payments.php' : 'admin_subscriptions.php'}`);
  };

  return (
    <>
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <h2>👑 Subscription Management</h2>
            <p>Manage and verify user subscriptions</p>
            {realTimeUpdates.new_subscriptions > 0 && (
              <div className="new-payments-indicator">
                <span className="new-payments-badge">{realTimeUpdates.new_subscriptions} new</span>
              </div>
            )}
          </div>
          <div className="card-actions">
            <button onClick={fetchSubscriptions} className="btn btn-icon" title="Refresh">
              🔄
            </button>
            <button 
              onClick={exportSubscriptionsToCSV}
              className="btn btn-icon"
              title="Export to CSV"
            >
              📥
            </button>
            {/* Debug button - remove in production */}
            <button 
              onClick={toggleApiEndpoint}
              className="btn btn-icon"
              title="Switch API endpoint (Debug)"
              style={{ fontSize: '12px', padding: '4px 8px' }}
            >
              🔧
            </button>
          </div>
        </div>

        {/* Debug info - remove in production */}
        <div className="debug-info" style={{ 
          padding: '8px 12px', 
          background: '#f8f9fa', 
          borderBottom: '1px solid #dee2e6',
          fontSize: '12px',
          color: '#666'
        }}>
          <strong>API:</strong> {apiEndpoint} | 
          <strong> Filter:</strong> {subscriptionStatusFilter} | 
          <strong> Results:</strong> {subscriptions.length} subscriptions
        </div>

        {/* Subscription Filters */}
        <div className="card-filters">
          <div className="filter-group">
            <label>🔍 Status</label>
            <select 
              value={subscriptionStatusFilter} 
              onChange={(e) => setSubscriptionStatusFilter(e.target.value)}
              className="form-select"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="active">Active</option>
              <option value="expired">Expired</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          
          <div className="filter-group search-group">
            <div className="search-wrapper">
              🔍
              <input
                type="text"
                placeholder="Search by username, email, phone, or transaction ID..."
                value={subscriptionSearchQuery}
                onChange={(e) => setSubscriptionSearchQuery(e.target.value)}
                className="search-input"
                onKeyPress={(e) => e.key === 'Enter' && fetchSubscriptions()}
              />
              {subscriptionSearchQuery && (
                <button 
                  onClick={() => setSubscriptionSearchQuery('')}
                  className="search-clear"
                  title="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Subscription Summary */}
        <div className="summary-cards">
          <div className="summary-card">
            <div className="summary-header pending">
              <h4>Pending</h4>
            </div>
            <div className="summary-content">
              <div className="summary-value">{subscriptionTotals.pendingCount}</div>
              <div className="summary-amount">Subscriptions</div>
            </div>
          </div>
          
          <div className="summary-card">
            <div className="summary-header active">
              <h4>Active</h4>
            </div>
            <div className="summary-content">
              <div className="summary-value">{subscriptionTotals.activeCount}</div>
              <div className="summary-amount">{subscriptionTotals.activeRevenue.toFixed(2)} Birr</div>
            </div>
          </div>
          
          <div className="summary-card">
            <div className="summary-header revenue">
              <h4>Total Revenue</h4>
            </div>
            <div className="summary-content">
              <div className="summary-value">{subscriptionTotals.totalRevenue.toFixed(2)}</div>
              <div className="summary-amount">Birr</div>
            </div>
          </div>
          
          <div className="summary-card">
            <div className="summary-header stats">
              <h4>Today's Revenue</h4>
            </div>
            <div className="summary-content">
              <div className="summary-value">{(dashboardStats.subscriptionRevenueToday || 0).toFixed(2)}</div>
              <div className="summary-amount">Birr</div>
            </div>
          </div>
        </div>

        {/* Messages */}
        {error && (
          <div className="alert alert-error">
            <div className="alert-content">
              <span>{error}</span>
              <button onClick={() => setError('')} className="alert-close">
                ✕
              </button>
            </div>
            <div style={{ marginTop: '8px' }}>
              <button onClick={fetchSubscriptions} className="btn btn-sm btn-outline">
                Retry
              </button>
            </div>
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

        {/* Subscription Table */}
        <div className="table-container">
          {subscriptionsLoading ? (
            <div className="loading-state">
              <div className="loader"></div>
              <p>Loading subscriptions...</p>
            </div>
          ) : subscriptions.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">👑</div>
              <h3>No subscriptions found</h3>
              <p>No subscriptions match your current filters</p>
              <button onClick={fetchSubscriptions} className="btn btn-primary">
                Refresh
              </button>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>User</th>
                  <th>Amount</th>
                  <th>Period</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Remaining</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {subscriptions.map((subscription) => (
                  <tr key={subscription.id} className={`data-row ${subscription.status}`}>
                    <td className="cell-id">#{subscription.id}</td>
                    <td className="cell-user">
                      <div className="user-avatar">
                        {subscription.username?.charAt(0) || 'U'}
                      </div>
                      <div className="user-details">
                        <div className="user-name">{subscription.username || `User #${subscription.user_id}`}</div>
                        <div className="user-email">{subscription.email || 'No email'}</div>
                        <div className="user-phone">{subscription.phone || 'No phone'}</div>
                      </div>
                    </td>
                    <td className="cell-amount">
                      <div className="amount-primary">{parseFloat(subscription.amount || 0).toFixed(2)} Birr</div>
                    </td>
                    <td className="cell-method">
                      <span className="method-tag">{subscription.subscription_period || 'monthly'}</span>
                    </td>
                    <td className="cell-date">
                      <div className="date-primary">{formatDate(subscription.start_date)}</div>
                    </td>
                    <td className="cell-date">
                      <div className="date-primary">{formatDate(subscription.end_date)}</div>
                    </td>
                    <td className="cell-days">
                      <div className={`days-remaining ${subscription.status === 'active' ? 'active' : 'inactive'}`}>
                        {formatRemainingDays(subscription.end_date)}
                      </div>
                    </td>
                    <td className="cell-status">
                      {getStatusBadge(subscription.status)}
                      {subscription.transaction_id && (
                        <div className="transaction-id">
                          <small>ID: {subscription.transaction_id}</small>
                        </div>
                      )}
                    </td>
                    <td className="cell-actions">
                      <div className="action-buttons">
                        <button 
                          onClick={() => openSubscriptionModal(subscription)}
                          className={`btn-action ${subscription.status === 'pending' ? 'btn-primary' : 'btn-secondary'}`}
                          title="View details"
                        >
                          {subscription.status === 'pending' ? <>👁️ Verify</> : '👁️ View'}
                        </button>
                        {subscription.screenshot_url && (
                          <button 
                            onClick={() => window.open(getScreenshotUrl(subscription.screenshot_url), '_blank')}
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

      {/* Subscription Details Modal */}
      {showSubscriptionModal && selectedSubscription && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <h2>👑 Subscription Details</h2>
              <button onClick={closeSubscriptionModal} className="modal-close">
                ✕
              </button>
            </div>

            <div className="modal-content">
              <div className="subscription-info">
                <div className="info-grid">
                  <div className="info-item">
                    <label>Subscription ID</label>
                    <div className="info-value">#{selectedSubscription.id}</div>
                  </div>
                  <div className="info-item">
                    <label>User</label>
                    <div className="info-value">{selectedSubscription.username}</div>
                  </div>
                  <div className="info-item">
                    <label>Amount</label>
                    <div className="info-value amount">{selectedSubscription.amount} Birr</div>
                  </div>
                  <div className="info-item">
                    <label>Period</label>
                    <div className="info-value tag">{selectedSubscription.subscription_period}</div>
                  </div>
                  <div className="info-item">
                    <label>Status</label>
                    <div className="info-value">
                      {getStatusBadge(selectedSubscription.status)}
                    </div>
                  </div>
                  <div className="info-item">
                    <label>Transaction ID</label>
                    <div className="info-value code">{selectedSubscription.transaction_id}</div>
                  </div>
                  <div className="info-item">
                    <label>Start Date</label>
                    <div className="info-value">{formatDate(selectedSubscription.start_date)}</div>
                  </div>
                  <div className="info-item">
                    <label>End Date</label>
                    <div className="info-value">{formatDate(selectedSubscription.end_date)}</div>
                  </div>
                  <div className="info-item">
                    <label>Remaining</label>
                    <div className="info-value remaining">
                      {formatRemainingDays(selectedSubscription.end_date)}
                    </div>
                  </div>
                  {selectedSubscription.phone && (
                    <div className="info-item">
                      <label>Phone</label>
                      <div className="info-value">{selectedSubscription.phone}</div>
                    </div>
                  )}
                  <div className="info-item">
                    <label>Created</label>
                    <div className="info-value">{formatDate(selectedSubscription.created_at)}</div>
                  </div>
                </div>

                {/* Screenshot */}
                <div className="screenshot-section">
                  <h3>Payment Screenshot</h3>
                  {selectedSubscription.screenshot_url ? (
                    <div className="screenshot-container">
                      <img 
                        src={getScreenshotUrl(selectedSubscription.screenshot_url)}
                        alt="Payment screenshot"
                        className="screenshot-image"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = 'https://via.placeholder.com/400x300?text=No+Image';
                        }}
                      />
                      <div className="screenshot-actions">
                        <button 
                          onClick={() => window.open(getScreenshotUrl(selectedSubscription.screenshot_url), '_blank')}
                          className="btn btn-sm"
                        >
                          Open Full Size
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="no-screenshot">
                      📷
                      <p>No screenshot provided</p>
                    </div>
                  )}
                </div>

                {/* Verification Form for pending subscriptions */}
                {selectedSubscription.status === 'pending' && (
                  <div className="verification-form">
                    <h3>Subscription Verification</h3>
                    <div className="form-group">
                      <label>Admin Notes</label>
                      <textarea
                        id="subscriptionAdminNotes"
                        className="form-textarea"
                        placeholder="Add notes about this subscription..."
                        rows="3"
                        disabled={processing}
                        defaultValue="Subscription verified and activated"
                      />
                    </div>
                    <div className="form-group">
                      <label>Rejection Reason (if rejecting)</label>
                      <textarea
                        id="subscriptionRejectionReason"
                        className="form-textarea"
                        placeholder="Enter reason for rejection..."
                        rows="2"
                        disabled={processing}
                      />
                    </div>
                    <div className="modal-actions">
                      <button
                        onClick={handleVerifySubscription}
                        className="btn btn-success"
                        disabled={processing}
                      >
                        {processing ? 'Processing...' : <>✓ Verify & Activate</>}
                      </button>
                      <button
                        onClick={handleRejectSubscription}
                        className="btn btn-danger"
                        disabled={processing}
                      >
                        ✗ Reject Subscription
                      </button>
                      <button
                        onClick={closeSubscriptionModal}
                        className="btn btn-secondary"
                        disabled={processing}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* View only for non-pending subscriptions */}
                {selectedSubscription.status !== 'pending' && (
                  <div className="view-only-notice">
                    <p>This subscription is already <strong>{selectedSubscription.status}</strong>.</p>
                    <div className="modal-actions">
                      <button
                        onClick={closeSubscriptionModal}
                        className="btn btn-primary"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Subscription;