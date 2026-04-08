import React, { useState, useEffect, useCallback } from 'react';
import './shop.css';

const RatingModal = ({ show, onClose, onSubmit, profileName, user, existingRating }) => {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [review, setReview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  
  const language = localStorage.getItem('preferredLanguage') || 'en';
  
  // Reset form when modal opens
  useEffect(() => {
    if (show) {
      setRating(existingRating || 0);
      setReview('');
      setError('');
      setSuccess(false);
      setHoverRating(0);
    }
  }, [show, existingRating]);
  
  const t = useCallback((key, defaultValue = '') => {
    const translations = {
      en: {
        rateProfile: 'Rate this profile',
        editRating: 'Edit your rating',
        yourRating: 'Your rating',
        yourReview: 'Your review (optional)',
        reviewPlaceholder: 'Share your experience with this agent/wholesaler...',
        reviewPlaceholderAgent: 'What was your experience working with this agent?',
        reviewPlaceholderWholesaler: 'What was your experience with this wholesaler?',
        submit: 'Submit Rating',
        update: 'Update Rating',
        cancel: 'Cancel',
        ratingRequired: 'Please select a rating',
        ratingSuccess: 'Thank you for your rating!',
        ratingUpdated: 'Rating updated successfully!',
        close: 'Close',
        rate: 'Rate',
        excellent: 'Excellent',
        good: 'Good',
        average: 'Average',
        poor: 'Poor',
        terrible: 'Terrible'
      },
      am: {
        rateProfile: 'ይህን ፕሮፋይል ደረጃ ይስጡ',
        editRating: 'ደረጃዎን ያስተካክሉ',
        yourRating: 'የእርስዎ ደረጃ',
        yourReview: 'ደረጃ (አማራጭ)',
        reviewPlaceholder: 'ከዚህ ወኪል/ጂምላ አከፋፋይ ጋር ያለዎትን ልምድ ያጋሩ...',
        reviewPlaceholderAgent: 'ከዚህ ወኪል ጋር ያለዎት ልምድ እንዴት ነበር?',
        reviewPlaceholderWholesaler: 'ከዚህ ጂምላ አከፋፋይ ጋር ያለዎት ልምድ እንዴት ነበር?',
        submit: 'ደረጃ አስገባ',
        update: 'ደረጃ አዘምን',
        cancel: 'ሰርዝ',
        ratingRequired: 'እባክዎ ደረጃ ይምረጡ',
        ratingSuccess: 'ለደረጃዎ እናመሰግናለን!',
        ratingUpdated: 'ደረጃዎ በተሳካ ሁኔታ ተዘምኗል!',
        close: 'ዝጋ',
        rate: 'ደረጃ',
        excellent: 'በጣም ጥሩ',
        good: 'ጥሩ',
        average: 'አማካይ',
        poor: 'ደካማ',
        terrible: 'በጣም ደካማ'
      }
    };
    return translations[language]?.[key] || defaultValue || key;
  }, [language]);
  
  const getRatingLabel = (ratingValue) => {
    const labels = {
      1: t('terrible', 'Terrible'),
      2: t('poor', 'Poor'),
      3: t('average', 'Average'),
      4: t('good', 'Good'),
      5: t('excellent', 'Excellent')
    };
    return labels[ratingValue] || '';
  };
  
  const handleSubmit = async () => {
    if (rating === 0) {
      setError(t('ratingRequired', 'Please select a rating'));
      return;
    }
    
    setSubmitting(true);
    setError('');
    
    try {
      const result = await onSubmit(rating, review);
      if (result.success) {
        setSuccess(true);
        setTimeout(() => {
          onClose();
        }, 1500);
      } else {
        setError(result.message || 'An error occurred. Please try again.');
      }
    } catch (err) {
      console.error('Error submitting rating:', err);
      setError('An error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };
  
  const handleClose = () => {
    if (!submitting) {
      onClose();
    }
  };
  
  if (!show) return null;
  
  const isEdit = existingRating > 0;
  const ratingLabel = rating > 0 ? getRatingLabel(rating) : '';
  
  return (
    <div className="rmodal-overlay" onClick={handleClose}>
      <div className="rmodal-container" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="rmodal-header">
          <div className="rmodal-header-icon">
            {isEdit ? '✏️' : '⭐'}
          </div>
          <h3 className="rmodal-title">
            {isEdit ? t('editRating', 'Edit your rating') : t('rateProfile', 'Rate this profile')}
          </h3>
          <button className="rmodal-close" onClick={handleClose} disabled={submitting}>
            ×
          </button>
        </div>
        
        {/* Profile Name */}
        <div className="rmodal-profile-name">
          <span className="rmodal-profile-icon">👤</span>
          <span className="rmodal-profile-text">{profileName}</span>
        </div>
        
        {/* Body */}
        <div className="rmodal-body">
          {!success ? (
            <>
              {/* Rating Stars */}
              <div className="rmodal-rating-section">
                <label className="rmodal-label">{t('yourRating', 'Your rating')}</label>
                <div className="rmodal-stars-container">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      className={`rmodal-star ${star <= (hoverRating || rating) ? 'active' : ''}`}
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      disabled={submitting}
                    >
                      ★
                    </button>
                  ))}
                </div>
                {rating > 0 && (
                  <div className="rmodal-rating-label">
                    <span className="rmodal-rating-value">{rating}</span>
                    <span className="rmodal-rating-text">/5 - {ratingLabel}</span>
                  </div>
                )}
              </div>
              
              {/* Review Textarea */}
              <div className="rmodal-review-section">
                <label className="rmodal-label">{t('yourReview', 'Your review (optional)')}</label>
                <textarea
                  className="rmodal-textarea"
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  placeholder={t('reviewPlaceholder', 'Share your experience...')}
                  rows="4"
                  disabled={submitting}
                />
                <div className="rmodal-textarea-hint">
                  {review.length}/500 characters
                </div>
              </div>
              
              {/* Error Message */}
              {error && (
                <div className="rmodal-error">
                  <span className="rmodal-error-icon">⚠️</span>
                  <span className="rmodal-error-text">{error}</span>
                </div>
              )}
            </>
          ) : (
            <div className="rmodal-success">
              <div className="rmodal-success-icon">✓</div>
              <h4 className="rmodal-success-title">
                {isEdit ? t('ratingUpdated', 'Rating updated successfully!') : t('ratingSuccess', 'Thank you for your rating!')}
              </h4>
              <p className="rmodal-success-text">
                {isEdit ? 'Your rating has been updated.' : 'Your feedback helps others make better decisions.'}
              </p>
            </div>
          )}
        </div>
        
        {/* Footer */}
        {!success && (
          <div className="rmodal-footer">
            <button 
              className="rmodal-btn rmodal-btn-secondary" 
              onClick={handleClose}
              disabled={submitting}
            >
              {t('cancel', 'Cancel')}
            </button>
            <button 
              className="rmodal-btn rmodal-btn-primary" 
              onClick={handleSubmit}
              disabled={submitting || rating === 0}
            >
              {submitting ? (
                <span className="rmodal-spinner"></span>
              ) : (
                isEdit ? t('update', 'Update Rating') : t('submit', 'Submit Rating')
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default RatingModal;