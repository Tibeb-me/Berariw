import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import './Admincommon.css';

// Base64 encoded SVG placeholder image
const PLACEHOLDER_IMAGE = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDMwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CiAgPHJlY3Qgd2lkdGg9IjMwMCIgaGVpZ2h0PSIyMDAiIGZpbGw9IiNFNUU1RTUiLz4KICA8cGF0aCBkPSJNMTAwIDgwTDE0MCAxMjBMMjAwIDcwTDI2MCAxMTBMMjYwIDEzMEgxMDBWODBaIiBmaWxsPSIjRjBGMEYwIi8+CiAgPGNpcmNsZSBjeD0iMTUwIiBjeT0iOTAiIHI9IjMwIiBmaWxsPSIjRjBGMEYwIi8+CiAgPHRleHQgeD0iNTAlIiB5PSI1MCUiIGRvbWluYW50LWJhc2VsaW5lPSJtaWRkbGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgSGVsdmV0aWNhLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmaWxsPSIjODg4ODg4Ij4KICAgIEltYWdlIE5vdCBGb3VuZAogIDwvdGV4dD4KPC9zdmc+';

const AdminListings = () => {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedListing, setSelectedListing] = useState(null);
  const [showListingModal, setShowListingModal] = useState(false);
  const [showDownModal, setShowDownModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [adminNote, setAdminNote] = useState('');
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [processing, setProcessing] = useState(false);
  
  const navigate = useNavigate();
  const { user, isAdmin, loading: authLoading } = useContext(AuthContext);

  // Authentication check
  useEffect(() => {
    if (authLoading) return;
    if (!user) navigate('/login');
    if (!isAdmin) navigate('/');
  }, [user, isAdmin, authLoading, navigate]);

  // Fetch listings when filters change
  useEffect(() => {
    if (user && isAdmin) {
      fetchListings();
    }
  }, [statusFilter, typeFilter, searchQuery]);

  const parseJSONResponse = async (response) => {
    const text = await response.text();
    try {
      return JSON.parse(text);
    } catch (parseError) {
      console.error('Failed to parse JSON:', parseError);
      throw new Error('Invalid server response');
    }
  };

  const fetchListings = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        action: 'listings',
        status: statusFilter,
        type: typeFilter,
        search: searchQuery
      }).toString();
      
      const response = await fetch(
        `https://berariw.negattech.com/api/admin_listing.php?${queryParams}`,
        { headers: { 'Accept': 'application/json' } }
      );
      
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      
      const data = await parseJSONResponse(response);
      
      if (data.success) {
        const allListings = [];
        
        // Process car listings
        if (data.cars?.length) {
          allListings.push(...data.cars.map(car => ({
            ...car,
            listing_type: 'car',
            status: mapDbStatusToAdmin(car.status),
            images: Array.isArray(car.images) ? car.images : [],
            display_title: `${car.brand || car.make || ''} ${car.model || ''} ${car.year ? `(${car.year})` : ''}`.trim() || 'Car Listing',
            ad_type: car.ad_type,
            is_agent_sale: car.is_agent_sale || (car.ad_type === 'agent-sale' ? 1 : 0),
            commission_type: car.commission_type,
            commission_percentage: car.commission_percentage,
            commission_fixed: car.commission_fixed,
            commission_fixed_numeric: car.commission_fixed_numeric,
            agency_name: car.agency_name,
            license_number: car.license_number
          })));
        }
        
        // Process house listings
        if (data.houses?.length) {
          allListings.push(...data.houses.map(house => ({
            ...house,
            listing_type: 'house',
            status: mapDbStatusToAdmin(house.status),
            images: Array.isArray(house.images) ? house.images : [],
            display_title: `${house.house_type || 'House'}${house.bedrooms ? ` - ${house.bedrooms} BR` : ''}${house.bathrooms ? `, ${house.bathrooms} BA` : ''}`,
            location: house.address || house.location || 'N/A',
            ad_type: house.ad_type,
            is_agent_sale: house.is_agent_sale || (house.ad_type === 'agent-sale' ? 1 : 0),
            commission_type: house.commission_type,
            commission_percentage: house.commission_percentage,
            commission_fixed: house.commission_fixed,
            commission_fixed_numeric: house.commission_fixed_numeric,
            agency_name: house.agency_name,
            license_number: house.license_number
          })));
        }
        
        // Process others listings
        if (data.others?.length) {
          allListings.push(...data.others.map(other => ({
            ...other,
            listing_type: 'other',
            status: mapDbStatusToAdmin(other.status),
            images: Array.isArray(other.images) ? other.images : [],
            display_title: other.title || other.sub_category || 'Other Item',
            ad_type: other.ad_type,
            is_agent_sale: other.is_agent_sale || (other.ad_type === 'agent-sale' ? 1 : 0),
            commission_type: other.commission_type,
            commission_percentage: other.commission_percentage,
            commission_fixed: other.commission_fixed,
            commission_fixed_numeric: other.commission_fixed_numeric,
            agency_name: other.agency_name,
            license_number: other.license_number
          })));
        }
        
        setListings(allListings.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
      } else {
        setError(data.message || 'Failed to fetch listings');
      }
    } catch (error) {
      console.error('Error fetching listings:', error);
      setError('Failed to load listings. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const mapDbStatusToAdmin = (dbStatus) => {
    const statusMap = {
      'available': 'active',
      'pending': 'pending',
      'sold': 'sold',
      'expired': 'expired',
      'rejected': 'rejected',
      'rented': 'rented'
    };
    return statusMap[dbStatus] || dbStatus;
  };

  // Modal handlers
  const openListingModal = (listing) => {
    setSelectedListing(listing);
    setShowListingModal(true);
    setError('');
    setSuccess('');
  };

  const closeListingModal = () => {
    setShowListingModal(false);
    setSelectedListing(null);
    setProcessing(false);
  };

  const openDownModal = (listing) => {
    setSelectedListing(listing);
    setAdminNote('');
    setShowDownModal(true);
    setShowDeleteModal(false);
  };

  const closeDownModal = () => {
    setShowDownModal(false);
    setAdminNote('');
    setSelectedListing(null);
    setProcessing(false);
  };

  const openDeleteModal = (listing) => {
    setSelectedListing(listing);
    setDeleteConfirmation('');
    setAdminNote('');
    setShowDeleteModal(true);
    setShowDownModal(false);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setDeleteConfirmation('');
    setAdminNote('');
    setSelectedListing(null);
    setProcessing(false);
  };

  // Admin action handler
  const handleAdminAction = async (action, payload) => {
    setProcessing(true);
    setError('');
    setSuccess('');

    try {
      const requestBody = {
        action: action,
        ...payload,
        admin_id: user.id,
        listing_type: selectedListing?.listing_type
      };
      
      const response = await fetch('https://berariw.negattech.com/api/admin_listing.php', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json', 
          'Accept': 'application/json'
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      
      const data = await parseJSONResponse(response);
      
      if (data.success) {
        let successMessage = '';
        switch (action) {
          case 'update_status':
            successMessage = `Listing ${payload.status} successfully!`;
            break;
          case 'toggle_featured':
            successMessage = `Listing ${payload.is_featured ? 'added to' : 'removed from'} featured successfully!`;
            break;
          case 'down_listing':
            successMessage = `${getListingTypeText(selectedListing.listing_type)} taken down successfully!`;
            setShowDownModal(false);
            setAdminNote('');
            break;
          case 'delete_listing':
            successMessage = `${getListingTypeText(selectedListing.listing_type)} permanently deleted from database!`;
            setShowDeleteModal(false);
            setDeleteConfirmation('');
            setAdminNote('');
            break;
          default:
            successMessage = 'Action completed successfully!';
        }
        
        setSuccess(successMessage);
        await fetchListings();
        
        if (['update_status', 'down_listing', 'delete_listing'].includes(action)) {
          setTimeout(() => {
            if (action === 'update_status') closeListingModal();
          }, 2000);
        }
      } else {
        setError(data.message || `Failed to ${action} listing`);
      }
    } catch (error) {
      console.error(`Error ${action} listing:`, error);
      setError(`Failed to ${action} listing. Please try again.`);
    } finally {
      setProcessing(false);
    }
  };

  const handleListingStatusChange = (listingId, newStatus) => {
    if (!window.confirm(`Are you sure you want to mark this listing as ${newStatus}?`)) return;
    handleAdminAction('update_status', { listing_id: listingId, status: newStatus });
  };

  const handleFeaturedToggle = (listingId, isFeatured) => {
    handleAdminAction('toggle_featured', {
      listing_id: listingId,
      is_featured: isFeatured ? 0 : 1
    });
  };

  const submitDownListing = () => {
    if (!adminNote.trim()) {
      setError('Please enter an admin note');
      return;
    }
    handleAdminAction('down_listing', {
      listing_id: selectedListing.id,
      admin_note: adminNote
    });
  };

  const submitPermanentDelete = () => {
    if (deleteConfirmation !== 'PERMANENTLY DELETE') {
      setError('Please type "per" to confirm');
      return;
    }
    
    if (!adminNote.trim()) {
      setError('Please enter an admin note');
      return;
    }
    
    if (!window.confirm('⚠️ This action CANNOT be undone. Continue?')) {
      return;
    }
    
    handleAdminAction('delete_listing', {
      listing_id: selectedListing.id,
      admin_note: adminNote
    });
  };

  // Format price
  const formatPrice = (price) => {
    if (price === null || price === undefined || price === '') {
      return 'N/A';
    }
    
    if (typeof price === 'number') {
      return new Intl.NumberFormat('en-ET', {
        style: 'currency',
        currency: 'ETB',
        minimumFractionDigits: 0
      }).format(price);
    }
    
    const cleanPrice = String(price).replace(/,/g, '');
    
    if (/^\d+(\.\d+)?$/.test(cleanPrice)) {
      const numericPrice = parseFloat(cleanPrice);
      return new Intl.NumberFormat('en-ET', {
        style: 'currency',
        currency: 'ETB',
        minimumFractionDigits: 0
      }).format(numericPrice);
    }
    
    return price;
  };

  // Format commission display
  const formatCommission = (listing) => {
    if (!listing || (!listing.is_agent_sale && listing.ad_type !== 'agent-sale')) return null;
    
    const commissionType = listing.commission_type;
    const commissionPercentage = listing.commission_percentage;
    const commissionFixed = listing.commission_fixed;
    const commissionFixedNumeric = listing.commission_fixed_numeric;
    
    if (commissionType === 'percentage' && commissionPercentage) {
      return `${commissionPercentage}% Commission`;
    } else if (commissionType === 'fixed') {
      if (commissionFixedNumeric) {
        return `Fixed: ${formatPrice(commissionFixedNumeric)}`;
      } else if (commissionFixed) {
        return `Fixed: ${commissionFixed}`;
      }
    } else if (commissionType === 'negotiable') {
      return 'Commission Negotiable';
    }
    
    return 'Commission Applies';
  };

  // Format other fields
  const formatField = (value) => {
    if (value === null || value === undefined || value === '') {
      return 'N/A';
    }
    return value;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now - date) / 86400000);
    
    if (diffDays < 1) return 'Today';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const getStatusBadge = (status) => {
    const badges = {
      'active': <span className="admin-listings-badge admin-listings-badge-success">Active</span>,
      'pending': <span className="admin-listings-badge admin-listings-badge-warning">Pending</span>,
      'sold': <span className="admin-listings-badge admin-listings-badge-info">Sold</span>,
      'rented': <span className="admin-listings-badge admin-listings-badge-info">Rented</span>,
      'expired': <span className="admin-listings-badge admin-listings-badge-secondary">Expired</span>,
      'rejected': <span className="admin-listings-badge admin-listings-badge-danger">Rejected</span>
    };
    return badges[status] || <span className="admin-listings-badge admin-listings-badge-light">{status}</span>;
  };

  const getAdTypeBadge = (adType, isAgentSale) => {
    if (isAgentSale || adType === 'agent-sale') {
      return <span className="admin-listings-badge admin-listings-badge-agent" title="Licensed Agent">
        🏢 Agent Sale
      </span>;
    } else if (adType === 'sale') {
      return <span className="admin-listings-badge admin-listings-badge-sale">💰 Sale</span>;
    } else if (adType === 'rent' || adType === 'for-rent') {
      return <span className="admin-listings-badge admin-listings-badge-rent">🔑 Rent</span>;
    } else if (adType === 'wanted') {
      return <span className="admin-listings-badge admin-listings-badge-wanted">🔍 Wanted</span>;
    }
    return null;
  };

  const getAgencyDisplay = (listing) => {
    if (!listing.is_agent_sale && listing.ad_type !== 'agent-sale') return null;
    if (!listing.agency_name && !listing.license_number) return null;
    
    return (
      <div className="admin-listings-agency-info">
        {listing.agency_name && <span>🏢 {listing.agency_name}</span>}
        {listing.license_number && <span>📜 {listing.license_number}</span>}
      </div>
    );
  };

  const getImageUrl = (imageName) => {
    if (!imageName) return PLACEHOLDER_IMAGE;
    if (imageName.startsWith('http') || imageName.startsWith('data:')) return imageName;
    const cleanName = imageName.split('/').pop();
    return `https://berariw.negattech.com/uploads/${cleanName}`;
  };

  const getListingIcon = (type) => {
    const icons = { car: '🚗', house: '🏠', other: '📦' };
    return icons[type] || '📋';
  };
  
  const getListingTypeText = (type) => {
    const types = { car: 'Car', house: 'House', other: 'Item' };
    return types[type] || 'Listing';
  };

  // Loading states
  if (authLoading) {
    return (
      <div className="admin-listings-container">
        <div className="admin-listings-loading-spinner">
          <div className="admin-listings-spinner"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="admin-listings-container">
        <div className="admin-listings-access-denied">
          <h2>Access Denied</h2>
          <p>You must be an administrator to access this page.</p>
          <button onClick={() => navigate('/login')} className="admin-listings-btn admin-listings-btn-primary">
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-listings-container">
      <header className="admin-listings-header">
        <div className="admin-listings-header-left">
          <h1>Listings Management</h1>
          <p>Welcome, {user.name || user.username}</p>
        </div>
        <div className="admin-listings-header-right">
          <div className="admin-listings-links">
            <Link to="/admin/payments" className="admin-listings-btn admin-listings-btn-outline">💳 Payments</Link>
            <Link to="/admin/users" className="admin-listings-btn admin-listings-btn-outline">👤 Users</Link>
            <Link to="/admin/featured" className="admin-listings-btn admin-listings-btn-outline">⭐ Featured</Link>
            <Link to="/admin/reports" className="admin-listings-btn admin-listings-btn-outline">📊 Reports</Link>
            <button onClick={() => navigate('/admin')} className="admin-listings-btn admin-listings-btn-outline">← Dashboard</button>
          </div>
        </div>
      </header>

      <div className="admin-listings-content-scrollable">
        {/* Filters */}
        <div className="admin-listings-filters-section">
          <div className="admin-listings-filter-controls">
            <div className="admin-listings-filter-group">
              <label>Type:</label>
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                <option value="all">All Listings</option>
                <option value="car">Cars Only</option>
                <option value="house">Houses Only</option>
                <option value="other">Items Only</option>
              </select>
            </div>
            
            <div className="admin-listings-filter-group">
              <label>Status:</label>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="sold">Sold</option>
                <option value="rented">Rented</option>
                <option value="expired">Expired</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            
            <div className="admin-listings-search-group">
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && fetchListings()}
              />
              <button onClick={fetchListings} className="admin-listings-search-btn">🔍</button>
            </div>
            
            <button onClick={fetchListings} className="admin-listings-refresh-btn" disabled={loading}>
              ↻ Refresh
            </button>
          </div>
          
          {/* Stats */}
          <div className="admin-listings-stats-bar">
            <span>Total: {listings.length}</span>
            <span>Cars: {listings.filter(l => l.listing_type === 'car').length}</span>
            <span>Houses: {listings.filter(l => l.listing_type === 'house').length}</span>
            <span>Items: {listings.filter(l => l.listing_type === 'other').length}</span>
            <span>Active: {listings.filter(l => l.status === 'active').length}</span>
            <span>Pending: {listings.filter(l => l.status === 'pending').length}</span>
            <span className="admin-listings-stat-agent">
              Agent Sales: {listings.filter(l => l.is_agent_sale || l.ad_type === 'agent-sale').length}
            </span>
          </div>
        </div>

        {/* Messages */}
        {error && (
          <div className="admin-listings-alert admin-listings-alert-error">
            <span>{error}</span>
            <button onClick={() => setError('')}>×</button>
          </div>
        )}
        
        {success && (
          <div className="admin-listings-alert admin-listings-alert-success">
            <span>{success}</span>
            <button onClick={() => setSuccess('')}>×</button>
          </div>
        )}

        {/* Listings Table */}
        <div className="admin-listings-table-container">
          {loading ? (
            <div className="admin-listings-loading-spinner">
              <div className="admin-listings-spinner"></div>
              <p>Loading listings...</p>
            </div>
          ) : listings.length === 0 ? (
            <div className="admin-listings-no-data">
              <p>No listings found</p>
              <button onClick={() => {
                setStatusFilter('all');
                setTypeFilter('all');
                setSearchQuery('');
                fetchListings();
              }} className="admin-listings-btn admin-listings-btn-primary">
                View All
              </button>
            </div>
          ) : (
            <table className="admin-listings-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Type</th>
                  <th>Details</th>
                  <th>Price</th>
                  <th>Ad Type</th>
                  <th>Status</th>
                  <th>Featured</th>
                  <th>Owner</th>
                  <th>Posted</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {listings.map((listing) => (
                  <tr key={`${listing.listing_type}_${listing.id}`}>
                    <td>#{listing.id}</td>
                    <td>
                      <span className={`admin-listings-type-badge ${listing.listing_type}`}>
                        {getListingIcon(listing.listing_type)} {getListingTypeText(listing.listing_type)}
                      </span>
                    </td>
                    <td>
                      <strong>{listing.display_title}</strong>
                      <div className="admin-listings-listing-location">
                        📍 {listing.location || listing.address || listing.city || 'N/A'}
                      </div>
                      {/* Agency info for agent sales */}
                      {(listing.is_agent_sale || listing.ad_type === 'agent-sale') && (
                        <div className="admin-listings-listing-agent">
                          {listing.agency_name && <span>🏢 {listing.agency_name}</span>}
                          {listing.commission_percentage && (
                            <span className="admin-listings-commission-badge">
                              {listing.commission_percentage}%
                            </span>
                          )}
                        </div>
                      )}
                      {listing.listing_type === 'car' && (
                        <div className="admin-listings-listing-details">
                          {listing.year && <span>Year: {formatField(listing.year)} | </span>}
                          {listing.mileage && <span>Mileage: {formatField(listing.mileage)}</span>}
                        </div>
                      )}
                      {listing.listing_type === 'house' && (
                        <div className="admin-listings-listing-details">
                          {listing.bedrooms && <span>BR: {formatField(listing.bedrooms)} | </span>}
                          {listing.bathrooms && <span>BA: {formatField(listing.bathrooms)} | </span>}
                          {listing.area && <span>Area: {formatField(listing.area)}</span>}
                        </div>
                      )}
                    </td>
                    <td><strong>{formatPrice(listing.price)}</strong></td>
                    <td>{getAdTypeBadge(listing.ad_type, listing.is_agent_sale)}</td>
                    <td>{getStatusBadge(listing.status)}</td>
                    <td>{listing.is_featured ? '⭐' : '○'}</td>
                    <td>
                      <div>{listing.user_name || `User #${listing.user_id}`}</div>
                    </td>
                    <td>{formatDate(listing.created_at)}</td>
                    <td className="admin-listings-listing-actions">
                      <button 
                        onClick={() => openListingModal(listing)} 
                        className="admin-listings-btn-view" 
                        title="View Details"
                      >
                        👁️
                      </button>
                      <div className="admin-listings-action-dropdown">
                        <button className="admin-listings-btn-more">⋮</button>
                        <div className="admin-listings-dropdown-menu">
                          {listing.status !== 'active' && (
                            <button onClick={() => handleListingStatusChange(listing.id, 'active')} disabled={processing}>
                              ✅ Approve
                            </button>
                          )}
                          <button 
                            onClick={() => openDownModal(listing)} 
                            disabled={processing} 
                            className="admin-listings-warning-item"
                          >
                            🚫 Soft Delete
                          </button>
                          <button 
                            onClick={() => openDeleteModal(listing)} 
                            disabled={processing} 
                            style={{ color: '#dc3545' }}
                          >
                            🗑️ Permanently Delete
                          </button>
                          <button onClick={() => handleFeaturedToggle(listing.id, listing.is_featured)} disabled={processing}>
                            {listing.is_featured ? '📌 Remove Featured' : '⭐ Mark Featured'}
                          </button>
                          {listing.listing_type === 'car' && listing.status !== 'sold' && (
                            <button onClick={() => handleListingStatusChange(listing.id, 'sold')} disabled={processing}>
                              🏷️ Mark Sold
                            </button>
                          )}
                          {listing.listing_type === 'house' && listing.ad_type === 'rent' && listing.status !== 'rented' && (
                            <button onClick={() => handleListingStatusChange(listing.id, 'rented')} disabled={processing}>
                              🏠 Mark Rented
                            </button>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Listing Details Modal */}
      {showListingModal && selectedListing && (
        <div className="admin-listings-modal-overlay">
          <div className="admin-listings-payment-modal">
            <div className="admin-listings-modal-header">
              <h2>{getListingIcon(selectedListing.listing_type)} {selectedListing.display_title}</h2>
              <button onClick={closeListingModal} className="admin-listings-close-modal" disabled={processing}>×</button>
            </div>

            <div className="admin-listings-modal-content">
              <div className="admin-listings-info-grid">
                <div><label>ID:</label> <span>#{selectedListing.id}</span></div>
                <div><label>Type:</label> <span>{getListingTypeText(selectedListing.listing_type)}</span></div>
                <div><label>Price:</label> <span>{formatPrice(selectedListing.price)}</span></div>
                <div><label>Ad Type:</label> <span>{getAdTypeBadge(selectedListing.ad_type, selectedListing.is_agent_sale)}</span></div>
                <div><label>Status:</label> <span>{getStatusBadge(selectedListing.status)}</span></div>
                <div><label>Featured:</label> <span>{selectedListing.is_featured ? 'Yes' : 'No'}</span></div>
                <div><label>Owner:</label> <span>{selectedListing.user_name || `User #${selectedListing.user_id}`}</span></div>
                <div><label>Location:</label> <span>{selectedListing.location || selectedListing.address || 'N/A'}</span></div>
                
                {/* Agent Sale Information Section */}
                {(selectedListing.is_agent_sale || selectedListing.ad_type === 'agent-sale') && (
                  <>
                    <div className="admin-listings-full-width">
                      <h3 className="admin-listings-agent-header">
                        🏢 Agent Sale Information
                      </h3>
                    </div>
                    
                    <div><label>Commission Type:</label> 
                      <span>
                        {selectedListing.commission_type === 'percentage' && 'Percentage'}
                        {selectedListing.commission_type === 'fixed' && 'Fixed Amount'}
                        {selectedListing.commission_type === 'negotiable' && 'Negotiable'}
                        {!selectedListing.commission_type && 'N/A'}
                      </span>
                    </div>
                    
                    {selectedListing.commission_type === 'percentage' && selectedListing.commission_percentage && (
                      <div><label>Commission %:</label> 
                        <span className="admin-listings-commission-value">
                          {selectedListing.commission_percentage}%
                        </span>
                      </div>
                    )}
                    
                    {selectedListing.commission_type === 'fixed' && (
                      <div><label>Fixed Commission:</label> 
                        <span className="admin-listings-commission-value">
                          {selectedListing.commission_fixed_numeric 
                            ? formatPrice(selectedListing.commission_fixed_numeric)
                            : selectedListing.commission_fixed || 'N/A'}
                        </span>
                      </div>
                    )}
                    
                    {selectedListing.agency_name && (
                      <div><label>Agency Name:</label> 
                        <span className="admin-listings-agency-name">
                          🏢 {selectedListing.agency_name}
                        </span>
                      </div>
                    )}
                    
                    {selectedListing.license_number && (
                      <div><label>License #:</label> 
                        <span className="admin-listings-license-badge">
                          📜 {selectedListing.license_number}
                        </span>
                      </div>
                    )}
                    
                    <div className="admin-listings-full-width">
                      <div className="admin-listings-agent-badge">
                        <i className="fas fa-check-circle"></i>
                        Licensed Real Estate Agent
                      </div>
                    </div>
                  </>
                )}
                
                {/* Car-specific fields */}
                {selectedListing.listing_type === 'car' && (
                  <>
                    <div><label>Make:</label> <span>{formatField(selectedListing.make || selectedListing.brand)}</span></div>
                    <div><label>Model:</label> <span>{formatField(selectedListing.model)}</span></div>
                    <div><label>Year:</label> <span>{formatField(selectedListing.year)}</span></div>
                    <div><label>Mileage:</label> <span>{formatField(selectedListing.mileage)}</span></div>
                    <div><label>Fuel Type:</label> <span>{formatField(selectedListing.fuel_type)}</span></div>
                    <div><label>Transmission:</label> <span>{formatField(selectedListing.transmission)}</span></div>
                  </>
                )}
                
                {/* House-specific fields */}
                {selectedListing.listing_type === 'house' && (
                  <>
                    <div><label>House Type:</label> <span>{formatField(selectedListing.house_type)}</span></div>
                    <div><label>Bedrooms:</label> <span>{formatField(selectedListing.bedrooms)}</span></div>
                    <div><label>Bathrooms:</label> <span>{formatField(selectedListing.bathrooms)}</span></div>
                    <div><label>Area:</label> <span>{selectedListing.area ? `${selectedListing.area} sqm` : 'N/A'}</span></div>
                    <div><label>Furnished:</label> <span>{selectedListing.furnished ? 'Yes' : 'No'}</span></div>
                  </>
                )}
                
                <div className="admin-listings-full-width">
                  <label>Description:</label>
                  <p className="admin-listings-description">{selectedListing.description || 'No description'}</p>
                </div>
              </div>

              {selectedListing.images?.length > 0 && (
                <div className="admin-listings-listing-images">
                  <h3>Images ({selectedListing.images.length})</h3>
                  <div className="admin-listings-image-gallery">
                    {selectedListing.images.map((image, i) => (
                      <div key={i} className="admin-listings-image-item">
                        <img src={getImageUrl(image)} alt={`Image ${i+1}`} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="admin-listings-modal-actions">
                {selectedListing.status !== 'active' && (
                  <button 
                    onClick={() => handleListingStatusChange(selectedListing.id, 'active')} 
                    disabled={processing}
                    className="admin-listings-btn-success"
                  >
                    ✅ Approve
                  </button>
                )}
                <button 
                  onClick={() => { closeListingModal(); openDownModal(selectedListing); }} 
                  className="admin-listings-btn-warning" 
                  disabled={processing}
                >
                  🚫 Soft Delete
                </button>
                <button 
                  onClick={() => { closeListingModal(); openDeleteModal(selectedListing); }} 
                  className="admin-listings-btn-danger" 
                  disabled={processing}
                >
                  🗑️ Permanent Delete
                </button>
                <button 
                  onClick={() => handleFeaturedToggle(selectedListing.id, selectedListing.is_featured)} 
                  disabled={processing}
                  className="admin-listings-btn-primary"
                >
                  {selectedListing.is_featured ? '📌 Remove Featured' : '⭐ Mark Featured'}
                </button>
                <button onClick={closeListingModal} className="admin-listings-btn-cancel" disabled={processing}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Soft Delete Modal */}
      {showDownModal && selectedListing && (
        <div className="admin-listings-modal-overlay">
          <div className="admin-listings-payment-modal">
            <div className="admin-listings-modal-header">
              <h2>Soft Delete {selectedListing.display_title}</h2>
              <button onClick={closeDownModal} className="admin-listings-close-modal" disabled={processing}>×</button>
            </div>

            <div className="admin-listings-modal-content">
              <div className="admin-listings-info-item admin-listings-warning-box">
                <p className="admin-listings-warning-text">
                  ⚠️ Soft delete hides the listing but keeps data in database. Can be restored later.
                </p>
              </div>

              <div className="admin-listings-form-group">
                <label>Admin Note <span className="admin-listings-required">*</span></label>
                <textarea
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Reason for soft delete..."
                  rows="3"
                  disabled={processing}
                  className="admin-listings-textarea"
                />
              </div>

              <div className="admin-listings-modal-actions">
                <button 
                  onClick={submitDownListing} 
                  className="admin-listings-btn-warning" 
                  disabled={processing || !adminNote.trim()}
                >
                  {processing ? 'Processing...' : 'Confirm Soft Delete'}
                </button>
                <button onClick={closeDownModal} className="admin-listings-btn-cancel" disabled={processing}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Permanent Delete Modal */}
      {showDeleteModal && selectedListing && (
        <div className="admin-listings-modal-overlay">
          <div className="admin-listings-payment-modal">
            <div className="admin-listings-modal-header admin-listings-modal-header-danger">
              <h2>⚠️ Permanent Delete</h2>
              <button onClick={closeDeleteModal} className="admin-listings-close-modal" disabled={processing}>×</button>
            </div>

            <div className="admin-listings-modal-content">
              <div className="admin-listings-info-item admin-listings-danger-box">
                <p className="admin-listings-danger-title">⚠️ THIS ACTION CANNOT BE UNDONE</p>
                <ul className="admin-listings-danger-list">
                  <li>All listing data permanently removed</li>
                  <li>All images deleted from server</li>
                  <li>All related records (favorites, messages) deleted</li>
                </ul>
              </div>

              <div className="admin-listings-form-group">
                <label>Type <span className="admin-listings-highlight">"PERMANENTLY DELETE"</span> to confirm <span className="admin-listings-required">*</span></label>
                <input
                  type="text"
                  value={deleteConfirmation}
                  onChange={(e) => setDeleteConfirmation(e.target.value)}
                  placeholder="PERMANENTLY DELETE"
                  disabled={processing}
                  className="admin-listings-delete-input"
                />
              </div>

              <div className="admin-listings-form-group">
                <label>Admin Note (Reason) <span className="admin-listings-required">*</span></label>
                <textarea
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Reason for permanent deletion..."
                  rows="3"
                  disabled={processing}
                  className="admin-listings-textarea"
                />
              </div>

              <div className="admin-listings-modal-actions">
                <button
                  onClick={submitPermanentDelete}
                  className="admin-listings-btn-danger admin-listings-btn-block"
                  disabled={processing || deleteConfirmation !== 'PERMANENTLY DELETE' || !adminNote.trim()}
                >
                  {processing ? 'Processing...' : '🗑️ PERMANENTLY DELETE'}
                </button>
                <button onClick={closeDeleteModal} className="admin-listings-btn-cancel admin-listings-btn-block" disabled={processing}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminListings;