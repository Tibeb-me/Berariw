import React, { useCallback } from 'react';
import './Post.css';

// ============================================================================
// PAYMENT MODAL - Step 1: Choose payment method (one-time or subscription)
// Step 2: Select payment provider (CBE, Telebirr, etc.)
// Step 3: Account details and screenshot upload
// ============================================================================
const PaymentModal = React.memo(({
  showPaymentModal,
  posting,
  selectedPaymentMethod,
  paymentStep,
  paymentMessage,
  paymentPreview,
  paymentScreenshot,
  userAdCount,
  t = (key, fallback) => fallback || key,
  paymentMethods,
  calculateAdPrice = () => 0,
  checkPaymentRequirement = () => ({ free: false }),
  closePaymentModal,
  handlePaymentNext,
  handlePaymentBack,
  handlePaymentSubmit,
  setSelectedPaymentMethod,
  setPaymentStep,
  copyToClipboard,
  removePaymentScreenshot,
  triggerPaymentFileInput,
  handlePaymentScreenshotUpload,
  paymentFileInputRef,
  handleSubscriptionSelect,
  isSubscriptionSelected,
  // Image review modal props
  showImageReviewModal,
  openImageReviewModal,
  closeImageReviewModal
}) => {
  
  const getSelectedPaymentMethod = useCallback(() => {
    return paymentMethods?.find(method => method.id === selectedPaymentMethod);
  }, [paymentMethods, selectedPaymentMethod]);

  if (!showPaymentModal) return null;

  const selectedMethod = getSelectedPaymentMethod();
  const adPrice = calculateAdPrice();
  const paymentRequirement = checkPaymentRequirement(adPrice);

  return (
    <div className="full-page-modal">
      <div className="full-modal-content">
        <button 
          onClick={closePaymentModal}
          className="full-modal-close-btn"
          disabled={posting}
        >
          ×
        </button>

        {/* STEP 1: Choose between one-time payment or subscription */}
        {paymentStep === 1 && (
          <div className="payment-step-1">
        
            <p>
              {userAdCount === 0 ? 
                t('firstAdFree', 'First ad is free!') : 
                t('balanceInsufficient', 'Your balance is insufficient')}
            </p>

            <div className="payment-options-grid">
              {/* Subscription Card - Placed First */}
              <div 
                className={`payment-option-card subscription-card ${isSubscriptionSelected ? 'selected' : ''}`}
                onClick={() => !posting && handleSubscriptionSelect?.(true)}
              >
                <div className="payment-option-header">
                  <h3>{t('monthlySubscription', 'Monthly Subscription')}</h3>
                  <span className="subscription-badge">{t('recommended', 'RECOMMENDED')}</span>
                </div>
                <div className="payment-option-details">
                  <p className="payment-amount subscription-amount">
                    <span className="amount">200</span>
                    <span className="currency"> {t('birr', 'Birr')}</span>
                    <span className="period">/{t('month', 'month')}</span>
                  </p>
                  <p className="payment-description">
                    {t('unlimitedAds', 'Unlimited ads for 30 days')}
                  </p>
                  <ul className="payment-features">
                    <li>✓ {t('unlimitedPosting', 'Post unlimited ads')}</li>
                  </ul>
                </div>
                <div className="payment-option-footer">
                  {isSubscriptionSelected && (
                    <div className="selected-indicator">✓ {t('selected', 'Selected')}</div>
                  )}
                </div>
              </div>

              {/* One-time Payment Card */}
              <div 
                className={`payment-option-card ${!isSubscriptionSelected ? 'selected' : ''}`}
                onClick={() => !posting && handleSubscriptionSelect?.(false)}
              >
                <div className="payment-option-header">
                  <h3>{t('payForThisAd', 'Pay for this Ad')}</h3>
                  {paymentRequirement?.free && (
                    <span className="free-badge">{t('free', 'FREE')}</span>
                  )}
                </div>
                <div className="payment-option-details">
                  <ul className="ad-price-list">
                                                            <li><strong>{t('fastsale', 'Fast sale')}</strong>: 10 {t('birr', 'Birr')} / {t('ad', 'ad')}</li>

                    <li><strong>{t('carSale', 'Car Sale')}</strong>: 10 {t('birr', 'Birr')} / {t('ad', 'ad')}</li>

                    <li><strong>{t('carRent', 'Car Rent')}</strong>: 9 {t('birr', 'Birr')} / {t('ad', 'ad')}</li>
                    <li><strong>{t('houseSale', 'House Sale')}</strong>: 10 {t('birr', 'Birr')} / {t('ad', 'ad')}</li>
                    <li><strong>{t('houseRent', 'House Rent')}</strong>: 9 {t('birr', 'Birr')} / {t('ad', 'ad')}</li>
                    <li><strong>{t('wanted', 'Wanted')}</strong>: 5 {t('birr', 'Birr')} / {t('ad', 'ad')}</li>
                     <li><strong>{t('others', 'others')}</strong>: 5 {t('birr', 'Birr')} / {t('ad', 'ad')}</li>
                  </ul>
                </div>
                <div className="payment-option-footer">
                  {!isSubscriptionSelected && (
                    <div className="selected-indicator">✓ {t('selected', 'Selected')}</div>
                  )}
                </div>
              </div>
            </div>

            <div className="payment-step-actions">
              <button
                onClick={closePaymentModal}
                className="cancel-payment-btn"
                disabled={posting}
              >
                {t('cancel', 'Cancel')}
              </button>
              <button
                onClick={handlePaymentNext}
                className="pay-now-btn"
                disabled={posting}
              >
                {isSubscriptionSelected ? 
                  t('subscribeNow', 'Subscribe Now') : 
                  t('payNow', 'Pay Now')}
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Select payment provider (CBE, Telebirr, etc.) */}
        {paymentStep === 2 && (
          <div className="adpay2-overlay">
            <div className="adpay2-card">
              <h2 className="adpay2-title">{t('howToPay', 'How to Pay')}</h2>
              <p className="adpay2-subtitle">
                {isSubscriptionSelected ? 
                  t('payForSubscription', 'Pay for your monthly subscription') : 
                  t('payForAd', 'Pay for your ad')}
              </p>

              <div className="adpay2-methods">
                {paymentMethods?.map((method) => (
                  <button
                    key={method.id}
                    className={`adpay2-btn adpay2-btn-${method.id} ${
                      selectedPaymentMethod === method.id ? 'adpay2-active' : ''
                    }`}
                    onClick={() => !posting && setSelectedPaymentMethod?.(method.id)}
                    disabled={posting}
                  >
                    {t('payWith', 'Pay with')} {method.name}
                  </button>
                ))}
              </div>

              <p className="adpay2-note">
                {t('useCBEAccountForAll', 'Use the same CBE account number for all payment methods')}
              </p>

              {paymentMessage && (
                <div className="adpay2-error">{paymentMessage}</div>
              )}

              <div className="adpay2-actions">
                <button
                  className="adpay2-back"
                  onClick={handlePaymentBack}
                  disabled={posting}
                >
                  {t('back', 'Back')}
                </button>
                <button
                  className="adpay2-next"
                  onClick={handlePaymentNext}
                  disabled={!selectedPaymentMethod || posting}
                >
                  {t('next', 'Next')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Account details and screenshot upload */}
        {paymentStep === 3 && (
          <div className="payment-step-3">
            <div className="selected-payment-method">
              <h3>{t('payWith', 'Pay with')} {selectedMethod?.name}</h3>
              <button 
                className="change-method-btn"
                onClick={() => setPaymentStep?.(2)}
                disabled={posting}
              >
                {t('changeMethod', 'Change Method')}
              </button>
            </div>

            <div className="transfer-instructions-section">
              <div className="account-info-card">
                <div className="account-info-header">
                  <span className="payment-method-badge">{selectedMethod?.name}</span>
                  <span className="same-account-note">{t('sameAccountForAll', 'Same account for all methods')}</span>
                </div>
                <div className="account-info-row">
                  <span>{t('accountName', 'Account Name')}:</span>
                  <span className="account-value">tibeb derso</span>
                </div>
                <div className="account-info-row">
                  <span>{t('accountNumber', 'Account Number')}:</span>
                  <span className="account-value">1000751194092</span>
                </div>
                <button 
                  onClick={() => copyToClipboard?.('1000751194092')}
                  className="copy-account-btn"
                  disabled={posting}
                >
                  {t('copyAccountNumber', 'Copy Account Number')}
                </button>
              </div>
              
              <p className="sms-instruction">
                {isSubscriptionSelected ? 
                  t('sendSubscriptionPaymentScreenshot', 'After payment, send us the screenshot for subscription activation') : 
                  t('sendPaymentScreenshot', 'After payment, send us the screenshot for verification')}
              </p>
            </div>

            <div className="screenshot-upload-section">
              <h4>{t('paymentScreenshot', 'Payment Screenshot')}</h4>
              {paymentPreview ? (
                <div className="screenshot-preview">
                  <img 
                    src={paymentPreview} 
                    alt={t('paymentScreenshot', 'Payment Screenshot')} 
                    onClick={openImageReviewModal}
                    className="clickable-preview"
                  />
                  <div className="screenshot-actions">
                    <button 
                      onClick={removePaymentScreenshot}
                      className="remove-screenshot-btn"
                      disabled={posting}
                    >
                      {t('remove', 'Remove')}
                    </button>
                    <button 
                      onClick={openImageReviewModal}
                      className="review-screenshot-btn"
                      disabled={posting}
                    >
                      🔍 {t('review', 'Review')}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="screenshot-upload-btn-container">
                  <input
                    type="file"
                    ref={paymentFileInputRef}
                    accept="image/*"
                    onChange={handlePaymentScreenshotUpload}
                    style={{ display: 'none' }}
                    disabled={posting}
                  />
                  <button 
                    className="upload-photo-btn"
                    onClick={triggerPaymentFileInput}
                    disabled={posting}
                  >
                    📎 {t('uploadScreenshot', 'Upload Screenshot')}
                  </button>
                </div>
              )}
              
              {paymentMessage && (
                <div className={`payment-message ${paymentMessage.includes(t('copied', 'copied')) ? 'success' : 'error'}`}>
                  {paymentMessage}
                </div>
              )}
            </div>

            <div className="modal-actions">
              <button
                onClick={handlePaymentBack}
                className="back-payment-btn"
                disabled={posting}
              >
                {t('back', 'Back')}
              </button>
              <button
                onClick={handlePaymentSubmit}
                className="submit-payment-btn"
                disabled={posting || !paymentScreenshot}
              >
                {posting ? t('submitting', 'Submitting...') : 
                  isSubscriptionSelected ? 
                    t('submitSubscription', 'Submit Subscription Payment') : 
                    t('submitPayment', 'Submit Payment')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

// ============================================================================
// IMAGE REVIEW MODAL - Shows only the screenshot and two buttons
// This modal appears after uploading a screenshot or clicking on the preview
// ============================================================================
const ImageReviewModal = React.memo(({
  showImageReviewModal,
  paymentPreview,
  posting,
  t = (key, fallback) => fallback || key,
  removePaymentScreenshot,
  handlePaymentSubmit,
  closeImageReviewModal,
  isSubscriptionSelected,
  paymentScreenshot
}) => {
  if (!showImageReviewModal) return null;

  return (
    <div className="full-page-modal image-review-modal">
      <div className="full-modal-content image-review-content">
        <button 
          onClick={closeImageReviewModal}
          className="full-modal-close-btn"
          disabled={posting}
        >
          ×
        </button>
        
        <div className="image-review-container">
          <h3 className="image-review-title">
            {t('reviewScreenshot', 'Review Payment Screenshot')}
          </h3>
          
          {paymentPreview && (
            <div className="image-review-preview">
              <img 
                src={paymentPreview} 
                alt={t('paymentScreenshot', 'Payment Screenshot')} 
                className="review-image"
              />
            </div>
          )}
          
          <div className="image-review-actions">
            <button 
              onClick={() => {
                removePaymentScreenshot();
                closeImageReviewModal();
              }}
              className="remove-screenshot-btn review-btn"
              disabled={posting}
            >
              ✕ {t('remove', 'Remove')}
            </button>
            
            <button
              onClick={() => {
                handlePaymentSubmit();
                closeImageReviewModal();
              }}
              className="submit-payment-btn review-btn"
              disabled={posting || !paymentScreenshot}
            >
              {posting ? t('submitting', 'Submitting...') : 
                isSubscriptionSelected ? 
                  t('submitSubscription', 'Submit Subscription') : 
                  t('submitPayment', 'Submit Payment')} ✓
            </button>
          </div>

          <p className="image-review-note">
            {t('reviewImageNote', 'Please verify that the screenshot is clear and shows the payment confirmation')}
          </p>
        </div>
      </div>
    </div>
  );
});

// ============================================================================
// THANK YOU MODAL - Shows success message after payment submission
// ============================================================================
const ThankYouModal = React.memo(({ 
  showThankYouModal, 
  t = (key, fallback) => fallback || key,
  closeThankYouModal,
  isSubscriptionSelected
}) => {
  if (!showThankYouModal) return null;

  return (
    <div className="full-page-modal">
      <div className="full-modal-content">
        <button 
          onClick={closeThankYouModal}
          className="full-modal-close-btn"
        >
          ×
        </button>
        
        <div className="thank-you-screen">
          <div className="thank-you-icon">✓</div>
          <h2>{t('thankYou', 'Thank You!')}</h2>
          <div className="thank-you-message">
            {isSubscriptionSelected ? (
              <>
                <p>{t('subscriptionPaymentSubmitted', 'Subscription payment submitted for activation')}</p>
                <p>{t('activateSubscription', 'We will activate your subscription within 24 hours')}</p>
                <p>{t('unlimitedAdsAccess', 'You will get unlimited ads posting access after activation')}</p>
              </>
            ) : (
              <>
                <p>{t('paymentSubmitted', 'Payment submitted for verification')}</p>
                <p>{t('verifyPayment', 'We will verify your payment within 24 hours')}</p>
                <p>{t('adAfterVerification', 'Your ad will be posted after verification')}</p>
              </>
            )}
          </div>
          <button
            onClick={closeThankYouModal}
            className="ok-btn"
          >
            {t('ok', 'OK')}
          </button>
        </div>
      </div>
    </div>
  );
});

export { PaymentModal, ImageReviewModal, ThankYouModal };