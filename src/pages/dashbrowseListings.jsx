// In dashBrowseListings.jsx - Updated with commission display for agent-sale
// FIXED: Using props from parent component
// UPDATED: Added "agent bonus" as a very small label UNDER the price (not inline)
// UPDATED: Replaced "Place:" text label with location icon

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

// Optimized ListingImage component with better image handling
const ListingImage = React.memo(function ListingImage({ 
  listing, 
  compact = false, 
  imageErrors, 
  t,
  getImageUrl,
  getListingTitle,
  handleImageError 
}) {
  const hasPhotos = listing.photos && listing.photos.length > 0;
  const firstPhoto = hasPhotos ? listing.photos[0] : null;
  const imageUrl = firstPhoto ? getImageUrl(firstPhoto) : null;
  const hasError = imageErrors[`${listing.id}_0`];
  const isCar = listing.category === 'cars';
  
  // Use requestIdleCallback or setTimeout for non-critical image loading
  useEffect(() => {
    if (imageUrl && !hasError && 'requestIdleCallback' in window) {
      window.requestIdleCallback(() => {
        const img = new Image();
        img.src = imageUrl;
      }, { timeout: 2000 });
    }
  }, [imageUrl, hasError]);

  if (!hasPhotos || hasError) {
    return (
      <div className="dash-no-image">
        <div className="dash-no-image-icon">{isCar ? '🚗' : '🏠'}</div>
        <div className="dash-no-image-text">{t('noImage', 'No Image')}</div>
        {hasPhotos && listing.photos.length > 0 && (
          <div className="dash-image-count">+{listing.photos.length}</div>
        )}
      </div>
    );
  }
  
  return (
    <>
      <img 
        src={imageUrl} 
        alt={getListingTitle(listing)}
        onError={() => handleImageError(listing.id, 0)}
        loading="lazy"
        decoding="async"
      />
      {!compact && listing.photos && listing.photos.length > 1 && (
        <div className="dash-image-count">+{listing.photos.length - 1}</div>
      )}
    </>
  );
});

// Commission Badge Component - Shows only commission info (NO "agent bonus" text here)
const CommissionBadge = React.memo(function CommissionBadge({ 
  listing, 
  t,
  formatPrice 
}) {
  const [showTooltip, setShowTooltip] = useState(false);
  
  if (!listing) {
    return null;
  }
  
  if (listing.ad_type !== 'agent-sale') {
    return null;
  }
  
  const commissionType = listing.commission_type;
  const commissionPercentage = listing.commission_percentage;
  const commissionFixed = listing.commission_fixed;
  
  let badgeText = '';
  let tooltipText = '';
  
  if (commissionType === 'percentage' && commissionPercentage) {
    badgeText = `${commissionPercentage}%`;
    tooltipText = `${t('commission', 'Commission')}: ${commissionPercentage}%`;
  } else if (commissionType === 'fixed' && commissionFixed) {
    const formattedFixed = formatPrice(commissionFixed);
    badgeText = formattedFixed;
    tooltipText = `${t('commission', 'Commission')}: ${formattedFixed}`;
  } else if (commissionType === 'negotiable') {
    badgeText = t('neg', 'Neg');
    tooltipText = t('commissionNegotiable', 'Commission Negotiable');
  } else {
    return null;
  }
  
  return (
    <div 
      className="dash-commission-badge"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
      onTouchStart={() => setShowTooltip(!showTooltip)}
    >
      <span className="dash-commission-icon">💰</span>
      <span className="dash-commission-text">{badgeText}</span>
      {showTooltip && (
        <div className="dash-commission-tooltip">
          {tooltipText}
        </div>
      )}
    </div>
  );
});

// Main Browse Listings Component - FIXED: Now works for ALL categories
const DashBrowseListings = React.memo(function DashBrowseListings({
  listingsRef,
  loading,
  imageErrors,
  handleViewListingDetails,
  formatAdType,
  getAdTypeClass,
  formatPrice,
  getListingTitle,
  getImageUrl,
  handleImageError,
  t,
  filterTrigger
}) {
  const navigate = useNavigate();
  
  const filteredListings = listingsRef.current?.filteredListings || [];

  // Helper function to get address for ANY listing type
  const getListingAddress = useCallback((listing) => {
    if (listing.address && listing.address.trim() !== '') {
      return listing.address;
    }
    return listing.location || t('location', 'Location not specified');
  }, [t]);

  // Format commission display for the small label UNDER the price
  const getCommissionDisplay = useCallback((listing) => {
    if (!listing || listing.ad_type !== 'agent-sale') return null;
    
    const commissionType = listing.commission_type;
    const commissionPercentage = listing.commission_percentage;
    const commissionFixed = listing.commission_fixed;
    
    if (commissionType === 'percentage' && commissionPercentage) {
      return `+${commissionPercentage}% ${t('agentBonus', 'agent bonus')}`;
    } else if (commissionType === 'fixed' && commissionFixed) {
      const formattedFixed = formatPrice(commissionFixed);
      return `+${formattedFixed} ${t('agentBonus', 'agent bonus')}`;
    } else if (commissionType === 'negotiable') {
      return t('commNeg', 'commission negotiable');
    }
    
    return null;
  }, [t, formatPrice]);

  if (loading) {
    return (
      <div className="dash-loading-message">
        <div className="dash-spinner"></div>
        <p>{t('loadingListings', 'Loading listings...')}</p>
      </div>
    );
  }

  if (filteredListings.length === 0) {
    return (
      <div className="dash-empty-message">
        <div className="dash-empty-icon">📋</div>
        <h3>{t('noListingsFound', 'No listings found')}</h3>
        <p>{t('tryAdjusting', 'Try adjusting your search or filters')}</p>
      </div>
    );
  }

  return (
    <div className="dash-listings-grid">
      {filteredListings.map(listing => {
        const adType = listing.ad_type || 'sale';
        const formattedAdType = formatAdType(adType);
        const isAgentSale = adType === 'agent-sale';
        const commissionDisplay = isAgentSale ? getCommissionDisplay(listing) : null;
        
        return (
          <div 
            key={listing.id} 
            className="dash-listing-card"
            onClick={(e) => handleViewListingDetails(listing, e)}
          >
            <div className="dash-listing-image">
              <ListingImage 
                listing={listing} 
                compact={true} 
                imageErrors={imageErrors}
                t={t}
                getImageUrl={getImageUrl}
                getListingTitle={getListingTitle}
                handleImageError={handleImageError}
              />
              {/* Overlay badge - shows just "2%" without "agent bonus" text */}
              {isAgentSale && (
                <CommissionBadge 
                  listing={listing}
                  t={t}
                  formatPrice={formatPrice}
                />
              )}
            </div>
            <div className="dash-listing-info">
              <div className="dash-listing-header">
                <h3>{getListingTitle(listing)}</h3>
              </div>
              <div className="dash-ad-type-section">
                <span className={`dash-listing-badge ${getAdTypeClass(adType)}`}>
                  {formattedAdType}
                </span>
              </div>
              
              {/* Location with icon */}
              <p className="dash-listing-location">
                <svg className="dash-location-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="currentColor"/>
                </svg>
                {getListingAddress(listing)}
              </p>
              
              {/* PRICE SECTION - Price on top, commission label as small text UNDER it */}
              <div className="dash-listing-price-section">
                <div className="dash-listing-price">
                  {formatPrice(listing.price)}
                </div>
                {/* Agent bonus label - very small, under the price, doesn't affect card size */}
                {commissionDisplay && (
                  <div className="dash-agent-bonus-label">
                    {commissionDisplay}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
});

export default DashBrowseListings;