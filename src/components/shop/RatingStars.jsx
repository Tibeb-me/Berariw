import React from 'react';

const RatingStars = ({ rating, totalRatings, size = 'small' }) => {
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 >= 0.5;
  const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
  
  const starSize = size === 'small' ? '16px' : size === 'large' ? '24px' : '20px';
  
  return (
    <div className="rating-stars">
      {[...Array(fullStars)].map((_, i) => (
        <span key={`full-${i}`} className="star full" style={{ fontSize: starSize }}>★</span>
      ))}
      {hasHalfStar && (
        <span className="star half" style={{ fontSize: starSize }}>½</span>
      )}
      {[...Array(emptyStars)].map((_, i) => (
        <span key={`empty-${i}`} className="star empty" style={{ fontSize: starSize }}>☆</span>
      ))}
      {totalRatings > 0 && (
        <span className="rating-count">({totalRatings})</span>
      )}
    </div>
  );
};

export default RatingStars;