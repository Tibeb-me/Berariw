import React, { useState, useEffect, useContext, useCallback, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext.jsx';
import RatingStars from './RatingStars.jsx';
import RatingModal from './RatingModal.jsx';
import DashboardFooter from '../../pages/dashboardFooter.jsx';
import './shopview.css';

// ==================== CLAIMABLE LISTING CARD COMPONENT ====================
const ClaimableListingCard = React.memo(({ listing, onViewListing, onClaim, onUnclaim, isClaimed, claiming, t, currentUserId }) => {
  const [imageError, setImageError] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editPrice, setEditPrice] = useState(listing.price || '');
  const [editDescription, setEditDescription] = useState(listing.description || '');
  const [updating, setUpdating] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  
  const getImageUrl = useCallback((photoUrl) => {
    if (!photoUrl) return null;
    if (photoUrl.startsWith('http')) return photoUrl;
    const cleanUrl = photoUrl.startsWith('/') ? photoUrl.substring(1) : photoUrl;
    if (cleanUrl.includes('uploads/')) {
      return `https://berariw.negattech.com/${cleanUrl}`;
    }
    return `https://berariw.negattech.com/uploads/${cleanUrl}`;
  }, []);
  
  const getListingTitle = useCallback((listing) => {
    if (!listing) return '';
    if (listing.title) return listing.title;
    if (listing.make && listing.model) return `${listing.make} ${listing.model}`;
    if (listing.house_type) return listing.house_type;
    return t('listing', 'Listing');
  }, [t]);
  
  const formatPrice = useCallback((price) => {
    if (!price) return t('priceN_A', 'Price N/A');
    const numericPrice = typeof price === 'string' ? parseFloat(price.replace(/,/g, '')) : price;
    if (isNaN(numericPrice)) return price;
    return `${numericPrice.toLocaleString()} ${t('birr', 'Birr')}`;
  }, [t]);
  
  const formatDate = useCallback((dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.ceil(Math.abs(now - date) / (1000 * 60 * 60 * 24));
    if (diffDays < 7) {
      return `${diffDays} ${diffDays === 1 ? t('day', 'day') : t('days', 'days')} ${t('ago', 'ago')}`;
    } else if (diffDays < 30) {
      const weeks = Math.floor(diffDays / 7);
      return `${weeks} ${weeks === 1 ? t('week', 'week') : t('weeks', 'weeks')} ${t('ago', 'ago')}`;
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  }, [t]);
  
  const getCommissionDisplay = useCallback(() => {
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
      return t('commNeg', 'comm neg');
    }
    
    return null;
  }, [listing, t, formatPrice]);
  
  const getCommissionBadgeText = useCallback(() => {
    if (!listing || listing.ad_type !== 'agent-sale') return null;
    
    const commissionType = listing.commission_type;
    const commissionPercentage = listing.commission_percentage;
    const commissionFixed = listing.commission_fixed;
    
    if (commissionType === 'percentage' && commissionPercentage) {
      return `${commissionPercentage}%`;
    } else if (commissionType === 'fixed' && commissionFixed) {
      return formatPrice(commissionFixed);
    } else if (commissionType === 'negotiable') {
      return t('neg', 'Neg');
    }
    
    return null;
  }, [listing, t, formatPrice]);
  
  const getTooltipText = useCallback(() => {
    if (!listing || listing.ad_type !== 'agent-sale') return null;
    
    const commissionType = listing.commission_type;
    const commissionPercentage = listing.commission_percentage;
    const commissionFixed = listing.commission_fixed;
    
    if (commissionType === 'percentage' && commissionPercentage) {
      return `${t('commission', 'Commission')}: ${commissionPercentage}%`;
    } else if (commissionType === 'fixed' && commissionFixed) {
      return `${t('commission', 'Commission')}: ${formatPrice(commissionFixed)}`;
    } else if (commissionType === 'negotiable') {
      return t('commissionNegotiable', 'Commission Negotiable');
    }
    
    return null;
  }, [listing, t, formatPrice]);
  
  const handleUpdateClaim = async () => {
    setUpdating(true);
    try {
      const response = await fetch('https://berariw.negattech.com/api/update-claimed-listing.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent_id: currentUserId,
          listing_id: listing.original_id || listing.id,
          listing_type: listing.category,
          price: editPrice,
          description: editDescription
        })
      });
      const data = await response.json();
      if (data.success) {
        setShowEditModal(false);
        onViewListing(listing.id, true, listing.agent_id || currentUserId);
      } else {
        alert(data.message || 'Update failed');
      }
    } catch (error) {
      console.error('Error updating claimed listing:', error);
      alert('Update failed');
    } finally {
      setUpdating(false);
    }
  };
  
  const listingImage = listing.photos?.[0] || listing.photo;
  
  const actualIsClaimed = listing.is_claimed === true;
  const actualAgentId = listing.agent_id;
  const isClaimedByCurrent = actualIsClaimed && actualAgentId === currentUserId;
  
  const isAgentSale = listing.ad_type === 'agent-sale';
  const commissionDisplay = isAgentSale ? getCommissionDisplay() : null;
  const commissionBadgeText = isAgentSale ? getCommissionBadgeText() : null;
  const tooltipText = isAgentSale ? getTooltipText() : null;
  
  // FIX 1: Always pass agent_id for claimed listings
  const handleCardClick = () => {
    if (actualIsClaimed && actualAgentId) {
      onViewListing(listing.id, true, actualAgentId);
    } else {
      onViewListing(listing.id, false, null);
    }
  };
  
  return (
    <>
      <div className="sv-listing-card">
        <div className="sv-listing-image" onClick={handleCardClick}>
          {!imageError && listingImage ? (
            <>
              <img 
                src={getImageUrl(listingImage)} 
                alt={getListingTitle(listing)}
                onError={() => setImageError(true)}
                loading="lazy"
              />
              {isAgentSale && commissionBadgeText && (
                <div 
                  className="sv-commission-badge"
                  onMouseEnter={() => setShowTooltip(true)}
                  onMouseLeave={() => setShowTooltip(false)}
                  onTouchStart={() => setShowTooltip(!showTooltip)}
                >
                  <span className="sv-commission-icon">💰</span>
                  <span className="sv-commission-text">{commissionBadgeText}</span>
                  {showTooltip && tooltipText && (
                    <div className="sv-commission-tooltip">
                      {tooltipText}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="sv-listing-placeholder">
              {listing.category === 'cars' ? '🚗' : listing.category === 'houses' ? '🏠' : '📦'}
            </div>
          )}
        </div>
        <div className="sv-listing-info">
          <h4 className="sv-listing-title">{getListingTitle(listing)}</h4>
          <div className="sv-listing-price-wrapper">
            <p className="sv-listing-price">{formatPrice(listing.price)}</p>
            {commissionDisplay && (
              <span className="sv-commission-info">
                {commissionDisplay}
              </span>
            )}
          </div>
          <div className="sv-listing-meta">
            <span className="sv-listing-time">🕒 {formatDate(listing.created_at)}</span>
          </div>
          <div className="sv-listing-actions">
            {isClaimedByCurrent ? (
              <>
                <button 
                  className="sv-edit-claim-btn"
                  onClick={() => {
                    setEditPrice(listing.price);
                    setEditDescription(listing.description);
                    setShowEditModal(true);
                  }}
                >
                  ✏️ Edit
                </button>
                <button 
                  className="sv-unclaim-btn"
                  onClick={() => onUnclaim(listing)}
                  disabled={claiming}
                >
                  {claiming ? '...' : '🗑️ Remove'}
                </button>
              </>
            ) : (
              <button 
                className="sv-claim-btn"
                onClick={() => onClaim(listing)}
                disabled={claiming}
              >
                {claiming ? '...' : '🤝 Claim to Sell'}
              </button>
            )}
          </div>
        </div>
      </div>
      
      {showEditModal && (
        <div className="sv-edit-modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="sv-edit-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="sv-edit-modal-header">
              <h3>Edit Claimed Listing</h3>
              <button className="sv-edit-modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="sv-edit-modal-body">
              <div className="sv-form-group">
                <label>Price</label>
                <input type="text" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} placeholder="Enter price" />
              </div>
              <div className="sv-form-group">
                <label>Description</label>
                <textarea value={editDescription} onChange={(e) => setEditDescription(e.target.value)} rows="4" placeholder="Enter description" />
              </div>
            </div>
            <div className="sv-edit-modal-footer">
              <button className="sv-cancel-btn" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="sv-save-btn" onClick={handleUpdateClaim} disabled={updating}>
                {updating ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
});

// ==================== REGULAR LISTING CARD COMPONENT ====================
const ListingCard = React.memo(({ listing, onViewListing, t }) => {
  const [imageError, setImageError] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  
  const getImageUrl = useCallback((photoUrl) => {
    if (!photoUrl) return null;
    if (photoUrl.startsWith('http')) return photoUrl;
    const cleanUrl = photoUrl.startsWith('/') ? photoUrl.substring(1) : photoUrl;
    if (cleanUrl.includes('uploads/')) {
      return `https://berariw.negattech.com/${cleanUrl}`;
    }
    return `https://berariw.negattech.com/uploads/${cleanUrl}`;
  }, []);
  
  const getListingTitle = useCallback((listing) => {
    if (!listing) return '';
    if (listing.title) return listing.title;
    if (listing.make && listing.model) return `${listing.make} ${listing.model}`;
    if (listing.house_type) return listing.house_type;
    return t('listing', 'Listing');
  }, [t]);
  
  const formatPrice = useCallback((price) => {
    if (!price) return t('priceN_A', 'Price N/A');
    const numericPrice = typeof price === 'string' ? parseFloat(price.replace(/,/g, '')) : price;
    if (isNaN(numericPrice)) return price;
    return `${numericPrice.toLocaleString()} ${t('birr', 'Birr')}`;
  }, [t]);
  
  const formatDate = useCallback((dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.ceil(Math.abs(now - date) / (1000 * 60 * 60 * 24));
    if (diffDays < 7) {
      return `${diffDays} ${diffDays === 1 ? t('day', 'day') : t('days', 'days')} ${t('ago', 'ago')}`;
    } else if (diffDays < 30) {
      const weeks = Math.floor(diffDays / 7);
      return `${weeks} ${weeks === 1 ? t('week', 'week') : t('weeks', 'weeks')} ${t('ago', 'ago')}`;
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  }, [t]);
  
  const getCommissionDisplay = useCallback(() => {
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
      return t('commNeg', 'comm neg');
    }
    
    return null;
  }, [listing, t, formatPrice]);
  
  const getCommissionBadgeText = useCallback(() => {
    if (!listing || listing.ad_type !== 'agent-sale') return null;
    
    const commissionType = listing.commission_type;
    const commissionPercentage = listing.commission_percentage;
    const commissionFixed = listing.commission_fixed;
    
    if (commissionType === 'percentage' && commissionPercentage) {
      return `${commissionPercentage}%`;
    } else if (commissionType === 'fixed' && commissionFixed) {
      return formatPrice(commissionFixed);
    } else if (commissionType === 'negotiable') {
      return t('neg', 'Neg');
    }
    
    return null;
  }, [listing, t, formatPrice]);
  
  const getTooltipText = useCallback(() => {
    if (!listing || listing.ad_type !== 'agent-sale') return null;
    
    const commissionType = listing.commission_type;
    const commissionPercentage = listing.commission_percentage;
    const commissionFixed = listing.commission_fixed;
    
    if (commissionType === 'percentage' && commissionPercentage) {
      return `${t('commission', 'Commission')}: ${commissionPercentage}%`;
    } else if (commissionType === 'fixed' && commissionFixed) {
      return `${t('commission', 'Commission')}: ${formatPrice(commissionFixed)}`;
    } else if (commissionType === 'negotiable') {
      return t('commissionNegotiable', 'Commission Negotiable');
    }
    
    return null;
  }, [listing, t, formatPrice]);
  
  const listingImage = listing.photos?.[0] || listing.photo;
  const isAgentSale = listing.ad_type === 'agent-sale';
  const commissionDisplay = isAgentSale ? getCommissionDisplay() : null;
  const commissionBadgeText = isAgentSale ? getCommissionBadgeText() : null;
  const tooltipText = isAgentSale ? getTooltipText() : null;
  
  return (
    <div className="sv-listing-card" onClick={() => onViewListing(listing.id, false, null)}>
      <div className="sv-listing-image">
        {!imageError && listingImage ? (
          <>
            <img src={getImageUrl(listingImage)} alt={getListingTitle(listing)} onError={() => setImageError(true)} loading="lazy" />
            {isAgentSale && commissionBadgeText && (
              <div 
                className="sv-commission-badge"
                onMouseEnter={() => setShowTooltip(true)}
                onMouseLeave={() => setShowTooltip(false)}
                onTouchStart={() => setShowTooltip(!showTooltip)}
              >
                <span className="sv-commission-icon">💰</span>
                <span className="sv-commission-text">{commissionBadgeText}</span>
                {showTooltip && tooltipText && (
                  <div className="sv-commission-tooltip">
                    {tooltipText}
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="sv-listing-placeholder">
            {listing.category === 'cars' ? '🚗' : listing.category === 'houses' ? '🏠' : '📦'}
          </div>
        )}
      </div>
      <div className="sv-listing-info">
        <h4 className="sv-listing-title">{getListingTitle(listing)}</h4>
        <div className="sv-listing-price-wrapper">
          <p className="sv-listing-price">{formatPrice(listing.price)}</p>
          {commissionDisplay && (
            <span className="sv-commission-info">
              {commissionDisplay}
            </span>
          )}
        </div>
        <div className="sv-listing-meta">
          <span className="sv-listing-time">🕒 {formatDate(listing.created_at)}</span>
        </div>
      </div>
    </div>
  );
});

// ==================== REVIEW CARD COMPONENT ====================
const ReviewCard = React.memo(({ review, formatDate, t }) => {
  const [avatarError, setAvatarError] = useState(false);
  
  const getAvatarUrl = useCallback((avatar) => {
    if (!avatar) return null;
    if (avatar.startsWith('http')) return avatar;
    const cleanUrl = avatar.startsWith('/') ? avatar.substring(1) : avatar;
    if (cleanUrl.includes('uploads/')) {
      return `https://berariw.negattech.com/${cleanUrl}`;
    }
    return `https://berariw.negattech.com/uploads/${cleanUrl}`;
  }, []);
  
  return (
    <div className="sv-review-card">
      <div className="sv-review-header">
        <div className="sv-reviewer-info">
          {!avatarError && review.profile_pic ? (
            <img src={getAvatarUrl(review.profile_pic)} alt={review.username} className="sv-reviewer-avatar" onError={() => setAvatarError(true)} />
          ) : (
            <div className="sv-reviewer-avatar-placeholder">
              {review.full_name?.charAt(0) || review.username?.charAt(0) || 'U'}
            </div>
          )}
          <div className="sv-reviewer-details">
            <span className="sv-reviewer-name">{review.full_name || review.username}</span>
            <span className="sv-review-date">{formatDate(review.created_at)}</span>
          </div>
        </div>
        <RatingStars rating={review.rating} size="small" />
      </div>
      {review.review && <p className="sv-review-text">{review.review}</p>}
    </div>
  );
});

// ==================== LOADING SKELETON ====================
const ProfileViewSkeleton = React.memo(() => {
  return (
    <div className="sv-profile-page-container">
      <div className="sv-profile-page">
        <div className="sv-header-skeleton"><div className="sv-skeleton-back"></div><div className="sv-skeleton-edit"></div></div>
        <div className="sv-avatar-skeleton"><div className="sv-skeleton-avatar"></div></div>
        <div className="sv-name-skeleton"><div className="sv-skeleton-title"></div><div className="sv-skeleton-text"></div><div className="sv-skeleton-rating"></div></div>
        <div className="sv-stats-skeleton"><div className="sv-skeleton-stat"></div><div className="sv-skeleton-stat"></div></div>
        <div className="sv-tabs-skeleton"><div className="sv-skeleton-tab"></div><div className="sv-skeleton-tab"></div></div>
      </div>
    </div>
  );
});

// ==================== QR CODE SHARE MODAL ====================
const QRShareModal = React.memo(({ show, onClose, shopUrl, shopName, t }) => {
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [combinedImageUrl, setCombinedImageUrl] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (show && shopUrl) {
      const encodedUrl = encodeURIComponent(shopUrl);
      const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodedUrl}&margin=10`;
      setQrCodeUrl(qrApiUrl);
      setCombinedImageUrl('');
    }
  }, [show, shopUrl]);

  const generateCombinedImage = useCallback(async () => {
    if (!qrCodeUrl || combinedImageUrl) return;
    
    setIsGenerating(true);
    try {
      const qrResponse = await fetch(qrCodeUrl);
      const qrBlob = await qrResponse.blob();
      const qrImage = await createImageBitmap(qrBlob);
      
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      const qrSize = 300;
      const attributionHeight = 60;
      const totalHeight = qrSize + attributionHeight;
      
      canvas.width = qrSize;
      canvas.height = totalHeight;
      
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(qrImage, 0, 0, qrSize, qrSize);
      
      ctx.fillStyle = '#4CAF50';
      ctx.font = 'bold 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Powered by Berariw', qrSize / 2, qrSize + 18);
      
      ctx.fillStyle = '#666666';
      ctx.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
      ctx.fillText('berariw.negattech.com', qrSize / 2, qrSize + 38);
      
      const dataUrl = canvas.toDataURL('image/png');
      setCombinedImageUrl(dataUrl);
    } catch (error) {
      console.error('Error generating combined image:', error);
    } finally {
      setIsGenerating(false);
    }
  }, [qrCodeUrl, combinedImageUrl]);

  useEffect(() => {
    if (qrCodeUrl && !combinedImageUrl && !isGenerating) {
      generateCombinedImage();
    }
  }, [qrCodeUrl, combinedImageUrl, isGenerating, generateCombinedImage]);

  const handleDownloadQR = async () => {
    if (!combinedImageUrl) {
      alert(t('generatingQR', 'Generating QR code with attribution...'));
      return;
    }
    
    setDownloading(true);
    try {
      const link = document.createElement('a');
      link.href = combinedImageUrl;
      link.download = `shop-${shopName.replace(/\s+/g, '-')}-qr.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      alert(t('qrDownloaded', 'QR code downloaded successfully!'));
    } catch (error) {
      console.error('Error downloading QR:', error);
      alert(t('qrDownloadError', 'Failed to download QR code'));
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyLink = () => {
    if (shopUrl) {
      navigator.clipboard.writeText(shopUrl);
      alert(t('linkCopied', 'Shop link copied to clipboard!'));
    }
  };

  const handleShare = async () => {
    if (navigator.share && shopUrl) {
      try {
        await navigator.share({
          title: shopName,
          text: t('shareText', `Check out ${shopName} on Berariw!`),
          url: shopUrl,
        });
      } catch (error) {
        console.error('Error sharing:', error);
      }
    } else {
      handleCopyLink();
    }
  };

  const handleModalContentClick = (e) => e.stopPropagation();

  if (!show) return null;

  return (
    <div className="sv-qr-modal-overlay" onClick={onClose}>
      <div className="sv-qr-modal-content" onClick={handleModalContentClick}>
        <div className="sv-qr-modal-header">
          <h2>{t('shareQR', 'Share QR Code')}</h2>
          <button type="button" className="sv-qr-modal-close" onClick={onClose}>×</button>
        </div>
        
        <div className="sv-qr-modal-body">
          <div className="sv-qr-container">
            {combinedImageUrl ? (
              <img 
                src={combinedImageUrl} 
                alt={`QR Code for ${shopName} with Berariw branding`}
                className="sv-qr-image"
                loading="lazy"
              />
            ) : qrCodeUrl ? (
              <div className="sv-qr-loading">
                <div className="sv-spinner-small"></div>
                <p>{t('generatingQR', 'Adding attribution...')}</p>
              </div>
            ) : (
              <div className="sv-qr-loading">
                <div className="sv-spinner-small"></div>
                <p>{t('generatingQR', 'Generating QR code...')}</p>
              </div>
            )}
          </div>
          
          <p className="sv-qr-instruction">{t('scanToView', 'Scan to view this shop')}</p>
          
          <div className="sv-qr-actions">
            <button 
              onClick={handleDownloadQR} 
              className="sv-qr-download-btn"
              disabled={downloading || !combinedImageUrl}
            >
              {downloading ? '📥...' : '📥 ' + t('downloadQR', 'Download QR')}
            </button>
            
            <button 
              onClick={handleCopyLink} 
              className="sv-qr-copy-btn"
            >
              📋 {t('copyLink', 'Copy Link')}
            </button>
            
            <button 
              onClick={handleShare} 
              className="sv-qr-share-btn"
            >
              📤 {t('shareVia', 'Share via...')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

// ==================== MESSAGE MODAL COMPONENT ====================
const MessageModal = React.memo(({ show, profile, messageText, setMessageText, sending, messageSuccess, messageError, onClose, onSend, t, getImageUrl, conversationId, onViewConversation }) => {
  const messageTextareaRef = useRef(null);
  
  useEffect(() => {
    if (show && messageTextareaRef.current) setTimeout(() => messageTextareaRef.current?.focus(), 100);
  }, [show]);

  useEffect(() => {
    const textarea = messageTextareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 150)}px`;
    }
  }, [messageText]);

  const handleMessageKeyPress = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSend(); } };
  const handleModalContentClick = (e) => e.stopPropagation();

  if (!show || !profile) return null;
  const isAgent = profile.profile_type === 'agent';
  const placeholderText = isAgent
    ? (t('messagePlaceholderAgent') || "Hi, I'm interested in working with you. Do you have any listings?")
    : (t('messagePlaceholderWholesaler') || "Hi, I'm interested in your products. Can we discuss?");

  return (
    <div className="sv-message-modal-overlay" onClick={onClose}>
      <div className="sv-message-modal-content" onClick={handleModalContentClick}>
        <div className="sv-message-modal-header">
          <h2>{t('sendMessage')}</h2>
          <button type="button" className="sv-message-modal-close-btn" onClick={onClose}>×</button>
        </div>
        <div className="sv-message-modal-profile-info">
          <div className="sv-message-modal-profile-image">
            {profile.profile_image ? (
              <img src={getImageUrl(profile.profile_image)} alt={profile.business_name} onError={(e) => { e.target.style.display = 'none'; e.target.parentNode.innerHTML = `<div class="sv-message-profile-placeholder">${isAgent ? '🤝' : '🏪'}</div>`; }} />
            ) : (
              <div className="sv-message-profile-placeholder">{isAgent ? '🤝' : '🏪'}</div>
            )}
          </div>
          <div className="sv-message-modal-profile-text">
            <div className="sv-message-modal-profile-name">{profile.business_name}</div>
            <div className="sv-message-modal-profile-type">{isAgent ? t('agent') : t('wholesaler')}</div>
          </div>
        </div>
        <div className="sv-message-modal-body">
          {messageSuccess ? (
            <div className="sv-message-success">
              <div className="sv-success-icon">✓</div>
              <h3>{t('conversationStarted')}</h3>
              <p>{t('messageSentSuccess')}</p>
              <p className="sv-hint">{t('continueInMessages')}</p>
              <div className="sv-success-actions">
                <button type="button" className="sv-success-btn sv-view-conversation-btn" onClick={onViewConversation}>{t('viewConversation')}</button>
                <button type="button" className="sv-success-btn sv-close-btn" onClick={onClose}>{t('close')}</button>
              </div>
            </div>
          ) : (
            <>
              <div className="sv-message-input-container">
                <label htmlFor="svMessageTextarea">{t('typeYourMessage')}</label>
                <textarea ref={messageTextareaRef} id="svMessageTextarea" value={messageText} onChange={(e) => setMessageText(e.target.value)} onKeyPress={handleMessageKeyPress} placeholder={placeholderText} rows="3" className="sv-message-textarea" disabled={sending} />
                {messageError && <div className="sv-message-error">{messageError}</div>}
                <div className="sv-message-hint">{t('messageHint') || "Your message will start a conversation with this person."}</div>
              </div>
              <div className="sv-message-modal-actions">
                <button type="button" onClick={onClose} className="sv-message-cancel-btn" disabled={sending}>{t('cancel')}</button>
                <button type="button" onClick={onSend} disabled={!messageText.trim() || sending} className="sv-message-send-btn">{sending ? t('sending') : t('send')}</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
});

// ==================== MAIN PROFILE VIEW COMPONENT ====================
const ShopProfileView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, shopProfile: currentUserShopProfile } = useContext(AuthContext);
  
  const [profile, setProfile] = useState(null);
  const [myListings, setMyListings] = useState([]);
  const [claimedListings, setClaimedListings] = useState([]);
  const [combinedListings, setCombinedListings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('listings');
  const [listingSubTab, setListingSubTab] = useState('my');
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [userRating, setUserRating] = useState(null);
  const [loadingListings, setLoadingListings] = useState(false);
  const [loadingClaimed, setLoadingClaimed] = useState(false);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [sortBy, setSortBy] = useState('recommended');
  const [claiming, setClaiming] = useState(false);
  const [isOwnProfileView, setIsOwnProfileView] = useState(false);
  
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [messageSuccess, setMessageSuccess] = useState(false);
  const [messageError, setMessageError] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  
  const [showQRModal, setShowQRModal] = useState(false);
  
  // State for About section "See more"
  const [aboutExpanded, setAboutExpanded] = useState(false);
  
  const [footerActiveTab, setFooterActiveTab] = useState('shop');
  const language = localStorage.getItem('preferredLanguage') || 'en';
  
  // FIX 2: Rating modal popup state
  const [hasTriggeredRatingModal, setHasTriggeredRatingModal] = useState(false);
  
  const currentUserType = currentUserShopProfile?.profile_type;
  
  const t = useCallback((key, defaultValue = '') => {
    const translations = {
      en: {
        back: 'Back', listings: 'Listings', claimed: 'Claimed', reviews: 'Reviews', call: 'Call', message: 'Message',
        editProfile: 'Edit Profile', location: 'Location', specialization: 'Specialization', category: 'Category',
        phone: 'Phone', email: 'Email', memberSince: 'Member since', noListings: 'No listings yet',
        noClaimed: 'No claimed listings yet', noReviews: 'No reviews yet', loading: 'Loading...',
        error: 'Error loading profile', viewListing: 'View', rate: 'Rate', rating: 'Rating',
        beFirstReview: 'Be the first to leave a review!', day: 'day', days: 'days', week: 'week',
        weeks: 'weeks', ago: 'ago', profileNotFound: 'Profile not found', listingsPosted: 'listings',
        editRating: 'Edit Rating', noDescription: 'No description provided.', birr: 'Br',
        yearsExperience: 'years exp', browse: 'Browse', post: 'Post', shop: 'Shop', messages: 'Messages',
        account: 'Account', sendMessage: 'Send Message', typeYourMessage: 'Type your message:',
        messagePlaceholderAgent: "Hi, I'm interested in working with you. Do you have any listings?",
        messagePlaceholderWholesaler: "Hi, I'm interested in your products. Can we discuss?",
        messageHint: "Your message will start a conversation with this person.",
        conversationStarted: 'Conversation Started!', messageSentSuccess: 'Your message has been sent successfully.',
        continueInMessages: 'Continue the conversation in your messages.', viewConversation: 'View Conversation',
        close: 'Close', cancel: 'Cancel', send: 'Send', sending: 'Sending...', agent: 'Agent',
        wholesaler: 'Wholesaler', pleaseEnterMessage: 'Please enter a message', cannotMessageSelf: 'You cannot send a message to yourself',
        loginRequiredAlert: 'Please login to send a message', failedToSend: 'Failed to send message',
        ads: 'ads', feedbacks: 'feedbacks', about: 'About', recommended: 'Recommended',
        newest: 'Newest', priceLowToHigh: 'Price: Low to High', priceHighToLow: 'Price: High to Low',
        myListings: 'My Listings', claimedListings: 'Claimed Listings', agentBonus: 'agent bonus',
        commission: 'Commission', commNeg: 'comm neg', neg: 'Neg', commissionNegotiable: 'Commission Negotiable',
        shareQR: 'Share QR Code', downloadQR: 'Download QR', copyLink: 'Copy Link', shareVia: 'Share via...',
        scanToView: 'Scan to view this shop', generatingQR: 'Adding attribution...',
        qrDownloaded: 'QR code downloaded successfully!', qrDownloadError: 'Failed to download QR code',
        linkCopied: 'Shop link copied to clipboard!', shareText: 'Check out my shop on Berariw!',
        seeMore: 'See more', seeLess: 'See less', rateThisShop: 'Rate this shop'
      },
      am: {
        back: 'ተመለስ', listings: 'ዝርዝሮች', claimed: 'የተጠየቁ', reviews: 'ግምገማዎች', call: 'ደውል', message: 'መልእክት',
        editProfile: 'መገለጫ አስተካክል', location: 'አካባቢ', specialization: 'ልዩ ችሎታ', category: 'ምድብ',
        phone: 'ስልክ', email: 'ኢሜይል', memberSince: 'አባል የሆነበት', noListings: 'ምንም ማስታወቂያዎች የሉም',
        noClaimed: 'ምንም የተጠየቁ ዝርዝሮች የሉም', noReviews: 'ምንም ግምገማዎች የሉም', loading: 'በመጫን ላይ...',
        error: 'ፕሮፋይል ማግኘት አልተቻለም', viewListing: 'ይመልከቱ', rate: 'ደረጃ ስጥ', rating: 'ደረጃ',
        beFirstReview: 'የመጀመሪያው ግምገማ ይስጡ!', day: 'ቀን', days: 'ቀናት', week: 'ሳምንት',
        weeks: 'ሳምንታት', ago: 'በፊት', profileNotFound: 'ፕሮፋይል አልተገኘም', listingsPosted: 'ማስታወቂያዎች',
        editRating: 'ደረጃ አስተካክል', noDescription: 'ምንም መግለጫ አልተሰጠም።', birr: 'ብር',
        yearsExperience: 'ዓመት ልምድ', browse: 'አስስ', post: 'ፖስት', shop: 'ሱቅ', messages: 'መልዕክቶች',
        account: 'አካውንት', sendMessage: 'መልእክት ላክ', typeYourMessage: 'መልእክትዎን ይጻፉ:',
        messagePlaceholderAgent: "ሰላም፣ ከእርስዎ ጋር መስራት እፈልጋለሁ። ምንም ዝርዝሮች አሉዎት?",
        messagePlaceholderWholesaler: "ሰላም፣ በምርቶችዎ ላይ ፍላጎት አለኝ። መወያየት እንችላለን?",
        messageHint: "መልእክትዎ ከዚህ ሰው ጋር ውይይት ይጀምራል።",
        conversationStarted: 'ውይይት ተጀምሯል!', messageSentSuccess: 'መልእክትዎ በተሳካ ሁኔታ ተልኳል።',
        continueInMessages: 'ውይይቱን በመልእክቶችዎ ውስጥ ይቀጥሉ።', viewConversation: 'ውይይት ይመልከቱ',
        close: 'ዝጋ', cancel: 'ሰርዝ', send: 'ላክ', sending: 'በመላክ ላይ...', agent: 'ወኪል',
        wholesaler: 'ጅምላ አከፋፋይ', pleaseEnterMessage: 'እባክዎ መልእክት ያስገቡ', cannotMessageSelf: 'ለራስዎ መልእክት መላክ አይችሉም',
        loginRequiredAlert: 'እባክዎ መልእክት ለመላክ ይግቡ', failedToSend: 'መልእክት መላክ አልተቻለም',
        ads: 'ማስታወቂያዎች', feedbacks: 'ግምገማዎች', about: 'ስለ', recommended: 'ፈልግ',
        newest: 'አዲስ', priceLowToHigh: 'ዋጋ: ዝቅተኛ ወደ ከፍተኛ', priceHighToLow: 'ዋጋ: ከፍተኛ ወደ ዝቅተኛ',
        myListings: 'የእኔ ማስታወቂያ', claimedListings: 'ለሽያጭ የመጡ', agentBonus: 'የኤጀንት ቦነስ',
        commission: 'ኮሚሽን', commNeg: 'ኮሚሽን ድርድር', neg: 'ድርድር', commissionNegotiable: 'ኮሚሽን ሊደራደር ይችላል',
        shareQR: 'QR ኮድ አጋራ', downloadQR: 'QR አውርድ', copyLink: 'ሊንክ ቅዳ', shareVia: 'በ... አጋራ',
        scanToView: 'ይህን ሱቅ ለማየት ይስካኑ', generatingQR: 'አትሪቡሽን በመጨመር ላይ...',
        qrDownloaded: 'QR ኮድ ተቀምጧል!', qrDownloadError: 'QR ኮድ ማውረድ አልተቻለም',
        linkCopied: 'የሱቅ ሊንክ ተቀድቷል!', shareText: 'በበራሪው ላይ ሱቄን ይመልከቱ',
        seeMore: 'ተጨማሪ ይመልከቱ', seeLess: 'ያንሱ', rateThisShop: 'ይህን ሱቅ ደረጃ ስጡ'
      }
    };
    return translations[language]?.[key] || defaultValue || key;
  }, [language]);
  
  const getImageUrl = useCallback((imagePath) => {
    if (!imagePath) return null;
    if (imagePath.startsWith('http')) return imagePath;
    const cleanUrl = imagePath.startsWith('/') ? imagePath.substring(1) : imagePath;
    if (cleanUrl.includes('uploads/')) return `https://berariw.negattech.com/${cleanUrl}`;
    return `https://berariw.negattech.com/uploads/${cleanUrl}`;
  }, []);
  
  const apiRequest = useCallback(async (endpoint, options = {}) => {
    const baseUrl = 'https://berariw.negattech.com/api/';
    try {
      const response = await fetch(`${baseUrl}${endpoint}`, { ...options, headers: { 'Content-Type': 'application/json', ...options.headers } });
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const responseText = await response.text();
      let data;
      try { data = JSON.parse(responseText); } catch { throw new Error(`Server returned non-JSON response`); }
      return data;
    } catch (error) { console.error(`API Error (${endpoint}):`, error); throw error; }
  }, []);
  
  const formatDate = useCallback((dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.ceil(Math.abs(now - date) / (1000 * 60 * 60 * 24));
    if (diffDays < 7) return `${diffDays} ${diffDays === 1 ? t('day', 'day') : t('days', 'days')} ${t('ago', 'ago')}`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} ${Math.floor(diffDays / 7) === 1 ? t('week', 'week') : t('weeks', 'weeks')} ${t('ago', 'ago')}`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }, [t]);
  
  // FIX 2: Check if user has already rated this profile
  const checkIfUserHasRated = useCallback(async (profileId) => {
    if (!user) return true;
    try {
      const response = await fetch(`https://berariw.negattech.com/api/check-user-rating.php?profile_id=${profileId}&user_id=${user.id}`);
      const data = await response.json();
      return data.hasRated === true;
    } catch (error) {
      console.error('Error checking rating status:', error);
      return true;
    }
  }, [user]);
  
  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    setImageError(false);
    try {
      const response = await fetch(`https://berariw.negattech.com/api/get-shop-profiles.php?user_id=${id}&include_ratings=1`);
      const data = await response.json();
      if (data.success && data.data && data.data.length > 0) {
        const profileData = data.data[0];
        setProfile(profileData);
        return profileData;
      } else { setError(t('profileNotFound')); return null; }
    } catch (err) { console.error('Error fetching profile:', err); setError(t('error')); return null; }
    finally { setLoading(false); }
  }, [id, t]);
  
  // FIX 2: Modified handleViewListing - stores pending rating in sessionStorage
  const handleViewListing = useCallback((listingId, isClaimed = false, agentId = null) => {
    // Store in sessionStorage that we came from this profile to show rating modal upon return
    const isOwnProfileFlag = user && user.id === profile?.user_id;
    if (profile && !isOwnProfileFlag && user && user.id !== profile.user_id) {
      sessionStorage.setItem('pending_rating_profile_id', profile.id);
      sessionStorage.setItem('pending_rating_profile_name', profile.business_name);
      sessionStorage.setItem('pending_rating_timestamp', Date.now().toString());
    }
    
    if (isClaimed && agentId) {
      navigate(`/listing/${listingId}?agent_id=${agentId}`);
    } else {
      navigate(`/listing/${listingId}`);
    }
  }, [navigate, profile, user]);
  
  const fetchUserListings = useCallback(async (userId) => {
    setLoadingListings(true);
    try {
      const viewerId = user?.id || 0;
      const response = await fetch(`https://berariw.negattech.com/api/get-user-listings.php?user_id=${userId}&viewer_id=${viewerId}`);
      const data = await response.json();
      if (data.success) {
        if (data.is_own_profile) {
          setIsOwnProfileView(true);
          setMyListings(data.my_listings || []);
          setClaimedListings(data.claimed_listings || []);
          setCombinedListings([]);
        } else {
          setIsOwnProfileView(false);
          setCombinedListings(data.listings || []);
          setMyListings([]);
          setClaimedListings([]);
        }
      }
    } catch (err) { console.error('Error fetching listings:', err); }
    finally { setLoadingListings(false); }
  }, [user]);
  
  const fetchClaimedListings = useCallback(async () => {
    if (currentUserType !== 'agent') return;
    setLoadingClaimed(true);
    try {
      const response = await fetch(`https://berariw.negattech.com/api/get-agent-claimed-listings.php?agent_id=${user.id}`);
      const data = await response.json();
      if (data.success) setClaimedListings(data.listings || []);
    } catch (err) { console.error('Error fetching claimed listings:', err); }
    finally { setLoadingClaimed(false); }
  }, [user, currentUserType]);
  
  const fetchReviews = useCallback(async (profileId) => {
    setLoadingReviews(true);
    try {
      const response = await fetch(`https://berariw.negattech.com/api/shop-ratings.php?action=get&profile_id=${profileId}&limit=20`);
      const data = await response.json();
      if (data.success) {
        setReviews(data.reviews || []);
        if (user && data.reviews) {
          const existingRating = data.reviews.find(r => r.user_id === user.id);
          if (existingRating) setUserRating(existingRating.rating);
        }
      }
    } catch (err) { console.error('Error fetching reviews:', err); }
    finally { setLoadingReviews(false); }
  }, [user]);
  
  const handleClaimListing = useCallback(async (listing) => {
    if (!user || currentUserType !== 'agent') { 
      alert('Only agents can claim listings to sell'); 
      return; 
    }
    setClaiming(true);
    try {
      const response = await fetch('https://berariw.negattech.com/api/claim-listing.php', {
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          agent_id: user.id, 
          listing_id: listing.id, 
          listing_type: listing.category, 
          wholesaler_id: profile.user_id 
        })
      });
      const data = await response.json();
      if (data.success) { 
        alert('Listing claimed successfully!'); 
        fetchUserListings(profile.user_id); 
      } else { 
        alert(data.message || 'Claim failed'); 
      }
    } catch (error) { 
      console.error('Error claiming listing:', error); 
      alert('Claim failed'); 
    } finally { 
      setClaiming(false); 
    }
  }, [user, currentUserType, profile, fetchUserListings]);
  
  const handleUnclaimListing = useCallback(async (listing) => {
    setClaiming(true);
    try {
      const response = await fetch('https://berariw.negattech.com/api/unclaim-listing.php', {
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          agent_id: user.id, 
          listing_id: listing.original_id || listing.id, 
          listing_type: listing.category 
        })
      });
      const data = await response.json();
      if (data.success) { 
        alert('Listing unclaimed successfully!'); 
        fetchClaimedListings(); 
        fetchUserListings(profile.user_id); 
      } else { 
        alert(data.message || 'Unclaim failed'); 
      }
    } catch (error) { 
      console.error('Error unclaiming listing:', error); 
      alert('Unclaim failed'); 
    } finally { 
      setClaiming(false); 
    }
  }, [user, fetchClaimedListings, fetchUserListings, profile]);
  
  // FIX 2: Check for pending rating when component mounts (after returning from listing)
  useEffect(() => {
    const checkForPendingRating = async () => {
      // Don't show if already triggered
      if (hasTriggeredRatingModal) return;
      // Don't show for own profile
      const isOwnProfileFlag = user && user.id === profile?.user_id;
      if (isOwnProfileFlag) return;
      // Don't show if user not logged in
      if (!user) return;
      // Don't show if profile not loaded
      if (!profile) return;
      
      // Check sessionStorage for pending rating
      const pendingProfileId = sessionStorage.getItem('pending_rating_profile_id');
      const pendingTimestamp = sessionStorage.getItem('pending_rating_timestamp');
      
      if (pendingProfileId && parseInt(pendingProfileId) === profile.id) {
        const timestamp = parseInt(pendingTimestamp, 10);
        const now = Date.now();
        const thirtyMinutes = 30 * 60 * 1000;
        
        // Only show if within 30 minutes
        if (now - timestamp < thirtyMinutes) {
          const hasRated = await checkIfUserHasRated(profile.id);
          
          if (!hasRated) {
            // Show rating modal
            setShowRatingModal(true);
            setHasTriggeredRatingModal(true);
          }
        }
        
        // Clear session storage
        sessionStorage.removeItem('pending_rating_profile_id');
        sessionStorage.removeItem('pending_rating_profile_name');
        sessionStorage.removeItem('pending_rating_timestamp');
      }
    };
    
    if (profile && !loading) {
      checkForPendingRating();
    }
  }, [profile, loading, user, hasTriggeredRatingModal, checkIfUserHasRated]);
  
  useEffect(() => {
    const loadProfileData = async () => {
      const profileData = await fetchProfile();
      if (profileData) {
        await Promise.all([fetchUserListings(profileData.user_id), fetchReviews(profileData.id)]);
        if (currentUserType === 'agent' && user?.id === profileData.user_id) fetchClaimedListings();
      }
    };
    loadProfileData();
  }, [fetchProfile, fetchUserListings, fetchReviews, fetchClaimedListings, user, currentUserType]);
  
  const sortedMyListings = useMemo(() => {
    if (!myListings.length) return [];
    const sorted = [...myListings];
    switch (sortBy) {
      case 'newest': return sorted.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      case 'price_low': return sorted.sort((a, b) => (parseFloat(String(a.price).replace(/,/g, '')) || 0) - (parseFloat(String(b.price).replace(/,/g, '')) || 0));
      case 'price_high': return sorted.sort((a, b) => (parseFloat(String(b.price).replace(/,/g, '')) || 0) - (parseFloat(String(a.price).replace(/,/g, '')) || 0));
      default: return sorted;
    }
  }, [myListings, sortBy]);
  
  const sortedClaimedListings = useMemo(() => {
    if (!claimedListings.length) return [];
    const sorted = [...claimedListings];
    switch (sortBy) {
      case 'newest': return sorted.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      case 'price_low': return sorted.sort((a, b) => (parseFloat(String(a.price).replace(/,/g, '')) || 0) - (parseFloat(String(b.price).replace(/,/g, '')) || 0));
      case 'price_high': return sorted.sort((a, b) => (parseFloat(String(b.price).replace(/,/g, '')) || 0) - (parseFloat(String(a.price).replace(/,/g, '')) || 0));
      default: return sorted;
    }
  }, [claimedListings, sortBy]);
  
  const sortedCombinedListings = useMemo(() => {
    if (!combinedListings.length) return [];
    const sorted = [...combinedListings];
    switch (sortBy) {
      case 'newest': return sorted.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      case 'price_low': return sorted.sort((a, b) => (parseFloat(String(a.price).replace(/,/g, '')) || 0) - (parseFloat(String(b.price).replace(/,/g, '')) || 0));
      case 'price_high': return sorted.sort((a, b) => (parseFloat(String(b.price).replace(/,/g, '')) || 0) - (parseFloat(String(a.price).replace(/,/g, '')) || 0));
      default: return sorted;
    }
  }, [combinedListings, sortBy]);
  
  const handleSubmitRating = useCallback(async (rating, review) => {
    if (!user) { navigate('/login'); return false; }
    try {
      const formData = new FormData();
      formData.append('user_id', user.id);
      formData.append('profile_id', profile.id);
      formData.append('rating', rating);
      formData.append('review', review || '');
      const response = await fetch('https://berariw.negattech.com/api/shop-ratings.php?action=rate', { method: 'POST', body: formData });
      const data = await response.json();
      if (data.success) { 
        await fetchReviews(profile.id); 
        setUserRating(rating);
        return { success: true }; 
      }
      else { return { success: false, message: data.message }; }
    } catch (err) { return { success: false, message: 'Network error' }; }
  }, [user, profile, fetchReviews, navigate]);
  
  const handleCall = useCallback(() => { 
    if (!profile.contact_phone) { 
      alert('No phone number provided'); 
      return; 
    } 
    window.open(`tel:${profile.contact_phone}`, '_self'); 
  }, [profile]);
  
  const sendMessage = useCallback(async () => {
    if (!profile || !user || !messageText.trim()) { 
      alert(t('pleaseEnterMessage')); 
      return; 
    }
    if (user.id === profile.user_id) { 
      alert(t('cannotMessageSelf')); 
      return; 
    }
    try {
      setSendingMessage(true);
      setMessageError(null);
      const messageData = { 
        action: "create_shop_profile_request", 
        buyer_id: user.id, 
        seller_id: profile.user_id, 
        shop_profile_id: profile.id, 
        message: messageText.trim() 
      };
      const data = await apiRequest('messages_api.php', { 
        method: "POST", 
        body: JSON.stringify(messageData) 
      });
      if (data.success) { 
        setMessageSuccess(true); 
        setConversationId(data.car_request_id || data.conversation_id); 
        setMessageText(''); 
      } else { 
        setMessageError(data.message || t('failedToSend')); 
      }
    } catch (err) { 
      console.error("Error sending message:", err); 
      setMessageError(err.message || t('failedToSend')); 
    } finally { 
      setSendingMessage(false); 
    }
  }, [profile, user, messageText, apiRequest, t]);
  
  const handleOpenMessageModal = useCallback(() => {
    if (!user) { 
      alert(t('loginRequiredAlert')); 
      navigate('/login'); 
      return; 
    }
    if (user.id === profile?.user_id) { 
      alert(t('cannotMessageSelf')); 
      return; 
    }
    setShowMessageModal(true); 
    setMessageSuccess(false); 
    setMessageError(null); 
    setMessageText(''); 
    setConversationId(null);
  }, [user, profile, navigate, t]);
  
  const handleViewConversation = useCallback(() => { 
    if (conversationId) { 
      navigate(`/messages?car_request_id=${conversationId}`); 
    } else { 
      navigate('/messages'); 
    } 
  }, [conversationId, navigate]);
  
  const handleEditProfile = useCallback(() => { 
    navigate('/shop/profile/edit'); 
  }, [navigate]);
  
  const handleBack = useCallback(() => { 
    navigate('/shop'); 
  }, [navigate]);
  
  const handleOpenQRModal = useCallback(() => {
    setShowQRModal(true);
  }, []);
  
  const handleCloseQRModal = useCallback(() => {
    setShowQRModal(false);
  }, []);
  
  const handleFooterNavClick = useCallback((tabId) => {
    if (tabId === 'browse') navigate('/dashboard');
    else if (tabId === 'post') navigate('/post');
    else if (tabId === 'messages') navigate('/messages');
    else if (tabId === 'account') navigate('/account');
    else if (tabId === 'shop') navigate('/shop');
  }, [navigate]);
  
  const isAgent = profile?.profile_type === 'agent';
  const isWholesaler = profile?.profile_type === 'wholesaler';
  const isOwnProfile = user && user.id === profile?.user_id;
  const avgRating = profile?.avg_rating || 0;
  const totalRatings = profile?.total_ratings || 0;
  const profileImageUrl = useMemo(() => { 
    if (!profile) return null; 
    return getImageUrl(profile.profile_image); 
  }, [profile, getImageUrl]);
  
  const navItems = useMemo(() => [
    { id: 'browse', label: t('browse'), icon: '🔍' },
    { id: 'post', label: t('post'), icon: '➕' },
    { id: 'shop', label: t('shop'), icon: '🛒' },
    { id: 'messages', label: t('messages'), icon: '💬' },
    { id: 'account', label: t('account'), icon: '👤' }
  ], [t]);
  
  const shopUrl = useMemo(() => {
    return `https://berariw.negattech.com/shop/profile/${id}`;
  }, [id]);
  
  if (loading) return <ProfileViewSkeleton />;
  if (error || !profile) {
    return (
      <div className="sv-profile-page-container">
        <div className="sv-profile-page">
          <div className="sv-header">
            <div className="sv-header-left">
              <button onClick={handleBack} className="sv-back-btn">{t('back')}</button>
            </div>
            <div className="sv-header-actions">
              {!isOwnProfile && profile?.contact_phone && (
                <button onClick={handleCall} className="sv-header-call-btn">📞</button>
              )}
              {!isOwnProfile && (
                <button onClick={handleOpenMessageModal} className="sv-header-message-btn">💬</button>
              )}
              {isOwnProfile && (
                <button onClick={handleEditProfile} className="sv-edit-btn">{t('editProfile')}</button>
              )}
            </div>
          </div>
          <div className="sv-error-state"><div className="sv-error-icon">⚠️</div><p>{error || t('profileNotFound')}</p><button onClick={handleBack} className="sv-back-btn-primary">{t('back')}</button></div>
        </div>
        <DashboardFooter navItems={navItems} activeTab={footerActiveTab} onNavClick={handleFooterNavClick} />
      </div>
    );
  }
  
  // ONLY show claimable for agents viewing wholesaler profiles (NOT on agent profiles)
  const showClaimableForAgents = currentUserType === 'agent' && !isOwnProfile && isWholesaler;
  const totalListingsCount = isOwnProfileView ? myListings.length + claimedListings.length : combinedListings.length;
  
  return (
    <div className="sv-profile-page-container">
      <div className="sv-profile-page">
        {/* HEADER */}
        <div className="sv-header">
          <div className="sv-header-left">
            <button onClick={handleBack} className="sv-back-btn">{t('back')}</button>
          </div>
          <div className="sv-header-actions">
            {!isOwnProfile && profile.contact_phone && (
              <button onClick={handleCall} className="sv-header-call-btn">📞</button>
            )}
            {!isOwnProfile && (
              <button onClick={handleOpenMessageModal} className="sv-header-message-btn">💬</button>
            )}
            {isOwnProfile && (
              <button onClick={handleEditProfile} className="sv-edit-btn">{t('editProfile')}</button>
            )}
          </div>
        </div>
        
        <div className="sv-profile-row">
          <div className="sv-avatar">
            {!imageError && profileImageUrl ? <img src={profileImageUrl} alt={profile.business_name} onError={() => setImageError(true)} /> : <div className="sv-avatar-placeholder">{isAgent ? '🤝' : '🏪'}</div>}
          </div>
          <div className="sv-info-compact">
            <h1 className="sv-name">{profile.business_name}</h1>
            {profile.full_name && <p className="sv-username">{profile.full_name}</p>}
            
            <div className="sv-rating-section">
              <div className="sv-rating-left">
                <RatingStars rating={avgRating} totalRatings={totalRatings} size="small" />
                {!isOwnProfile && user && (
                  <button className="sv-rate-button" onClick={() => setShowRatingModal(true)}>
                    {userRating ? t('editRating') : t('rate')}
                  </button>
                )}
              </div>
              <button onClick={handleOpenQRModal} className="sv-qr-rate-btn">
                📱 {t('shareQR', 'QR')}
              </button>
            </div>
            
            {profile.location && (
              <div className="sv-location-compact">
                <span className="sv-location-icon">📍</span>
                <span>{profile.location}</span>
              </div>
            )}
            <div className="sv-stats-compact">
              <div className="sv-stat"><span className="sv-stat-number">{totalListingsCount}</span><span className="sv-stat-label">{t('ads')}</span></div>
              <div className="sv-stat"><span className="sv-stat-number">{totalRatings}</span><span className="sv-stat-label">{t('feedbacks')}</span></div>
            </div>
          </div>
        </div>
        
        {/* ABOUT SECTION */}
        <div className="sv-about-card">
          <div className="sv-about-header" onClick={() => setAboutExpanded(!aboutExpanded)}>
            <h3 className="sv-about-title">
              <span className="sv-about-title-icon">📖</span>
              {t('about')}
              <span className="sv-about-chevron">{aboutExpanded ? '▲' : '▼'}</span>
            </h3>
          </div>
          
          <div className={`sv-about-content ${aboutExpanded ? 'expanded' : 'collapsed'}`}>
            <p className="sv-about-text">
              {profile.description || t('noDescription')}
            </p>
            
            <div className="sv-about-info-list">
              {(isAgent ? profile.specialization : profile.category) && (
                <div className="sv-about-info-item">
                  <span className="sv-about-info-icon">{isAgent ? '🎯' : '📦'}</span>
                  <span className="sv-about-info-text">
                    {isAgent ? profile.specialization : profile.category}
                  </span>
                </div>
              )}
              
              {profile.experience && isAgent && (
                <div className="sv-about-info-item">
                  <span className="sv-about-info-icon">⭐</span>
                  <span className="sv-about-info-text">{profile.experience} {t('yearsExperience')}</span>
                </div>
              )}
              
              {profile.contact_phone && (
                <div className="sv-about-info-item">
                  <span className="sv-about-info-icon">📞</span>
                  <a href={`tel:${profile.contact_phone}`} className="sv-about-info-link">
                    {profile.contact_phone}
                  </a>
                </div>
              )}
              
              <div className="sv-about-info-item">
                <span className="sv-about-info-icon">📅</span>
                <span className="sv-about-info-text">{t('memberSince')} {formatDate(profile.created_at)}</span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="sv-tabs">
          <button className={`sv-tab ${activeTab === 'listings' ? 'active' : ''}`} onClick={() => setActiveTab('listings')}>{t('listings')} · {totalListingsCount}</button>
          <button className={`sv-tab ${activeTab === 'reviews' ? 'active' : ''}`} onClick={() => setActiveTab('reviews')}>{t('reviews')} · {totalRatings}</button>
        </div>
        
        {activeTab === 'listings' && isOwnProfileView && (
          <div className="sv-sub-tabs">
            <button className={`sv-sub-tab ${listingSubTab === 'my' ? 'active' : ''}`} onClick={() => setListingSubTab('my')}>{t('myListings')} ({myListings.length})</button>
            <button className={`sv-sub-tab ${listingSubTab === 'claimed' ? 'active' : ''}`} onClick={() => setListingSubTab('claimed')}>{t('claimedListings')} ({claimedListings.length})</button>
          </div>
        )}
        
        {activeTab === 'listings' && totalListingsCount > 0 && (
          <div className="sv-sort-section">
            <label className="sv-sort-label">{t('sortBy')}:</label>
            <select className="sv-sort-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="recommended">{t('recommended')}</option>
              <option value="newest">{t('newest')}</option>
              <option value="price_low">{t('priceLowToHigh')}</option>
              <option value="price_high">{t('priceHighToLow')}</option>
            </select>
          </div>
        )}
        
        <div className="sv-tab-content">
          {activeTab === 'listings' && (
            <>
              {isOwnProfileView ? (
                listingSubTab === 'my' ? (
                  <div className="sv-listings-section">
                    {loadingListings ? <div className="sv-loading-spinner"><div className="sv-spinner"></div></div> :
                      sortedMyListings.length === 0 ? <div className="sv-empty-state"><div className="sv-empty-icon">📭</div><p>{t('noListings')}</p></div> :
                      <div className="sv-listings-grid">{sortedMyListings.map(listing => <ListingCard key={listing.id} listing={listing} onViewListing={handleViewListing} t={t} />)}</div>}
                  </div>
                ) : (
                  <div className="sv-listings-section">
                    {loadingClaimed ? <div className="sv-loading-spinner"><div className="sv-spinner"></div></div> :
                      sortedClaimedListings.length === 0 ? <div className="sv-empty-state"><div className="sv-empty-icon">📭</div><p>{t('noClaimed')}</p></div> :
                      <div className="sv-listings-grid">{sortedClaimedListings.map(listing => <ClaimableListingCard key={listing.id} listing={{...listing, is_claimed: true, agent_id: user.id}} onViewListing={handleViewListing} onClaim={handleClaimListing} onUnclaim={handleUnclaimListing} isClaimed={true} claiming={claiming} t={t} currentUserId={user.id} />)}</div>}
                  </div>
                )
              ) : showClaimableForAgents ? (
                <div className="sv-listings-section">
                  {loadingListings ? <div className="sv-loading-spinner"><div className="sv-spinner"></div></div> :
                    sortedCombinedListings.length === 0 ? <div className="sv-empty-state"><div className="sv-empty-icon">📭</div><p>{t('noListings')}</p></div> :
                    <div className="sv-listings-grid">
                      {sortedCombinedListings.map(listing => (
                        <ClaimableListingCard 
                          key={listing.id} 
                          listing={listing}
                          onViewListing={handleViewListing}
                          onClaim={handleClaimListing}
                          onUnclaim={handleUnclaimListing}
                          isClaimed={listing.is_claimed || false}
                          claiming={claiming}
                          t={t}
                          currentUserId={user?.id}
                        />
                      ))}
                    </div>}
                </div>
              ) : (
                <div className="sv-listings-section">
                  {loadingListings ? <div className="sv-loading-spinner"><div className="sv-spinner"></div></div> :
                    sortedCombinedListings.length === 0 ? <div className="sv-empty-state"><div className="sv-empty-icon">📭</div><p>{t('noListings')}</p></div> :
                    <div className="sv-listings-grid">{sortedCombinedListings.map(listing => <ListingCard key={listing.id} listing={listing} onViewListing={handleViewListing} t={t} />)}</div>}
                </div>
              )}
            </>
          )}
          
          {activeTab === 'reviews' && (
            <div className="sv-reviews-section">
              {loadingReviews ? <div className="sv-loading-spinner"><div className="sv-spinner"></div></div> :
                reviews.length === 0 ? <div className="sv-empty-state"><div className="sv-empty-icon">💬</div><p>{t('noReviews')}</p>{!isOwnProfile && user && <button className="sv-write-review-btn" onClick={() => setShowRatingModal(true)}>⭐ {t('beFirstReview')}</button>}</div> :
                <div className="sv-reviews-list">{reviews.map(review => <ReviewCard key={review.id} review={review} formatDate={formatDate} t={t} />)}</div>}
            </div>
          )}
        </div>
        
        <RatingModal show={showRatingModal} onClose={() => setShowRatingModal(false)} onSubmit={handleSubmitRating} profileName={profile.business_name} user={user} existingRating={userRating} />
      </div>
      
      <MessageModal show={showMessageModal} profile={profile} messageText={messageText} setMessageText={setMessageText} sending={sendingMessage} messageSuccess={messageSuccess} messageError={messageError} onClose={() => { setShowMessageModal(false); setMessageText(''); setMessageSuccess(false); setMessageError(null); setConversationId(null); }} onSend={sendMessage} onViewConversation={handleViewConversation} t={t} getImageUrl={getImageUrl} conversationId={conversationId} />
      
      <QRShareModal 
        show={showQRModal} 
        onClose={handleCloseQRModal} 
        shopUrl={shopUrl} 
        shopName={profile.business_name} 
        t={t} 
      />
      
      <DashboardFooter navItems={navItems} activeTab={footerActiveTab} onNavClick={handleFooterNavClick} />
    </div>
  );
};

export default ShopProfileView;