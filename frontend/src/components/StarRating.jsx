import { useState } from 'react';
import { Star } from 'lucide-react';

export function StarDisplay({ rating, count, emptyText = 'No ratings yet' }) {
  if (rating === null || rating === undefined) {
    return <span style={{ color: 'var(--ink-muted)' }}>{emptyText}</span>;
  }

  const numeric = Number(rating);
  const rounded = Math.round(numeric);

  return (
    <span className="star-display">
      <span className="stars-row" aria-label={`${numeric} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            size={15}
            fill={n <= rounded ? '#f59e0b' : 'none'}
            stroke={n <= rounded ? '#f59e0b' : '#cbd5e1'}
          />
        ))}
      </span>
      <span className="star-value">{numeric.toFixed(numeric % 1 === 0 ? 1 : 2)}</span>
      {typeof count === 'number' && (
        <span className="star-count">
          ({count} {count === 1 ? 'rating' : 'ratings'})
        </span>
      )}
    </span>
  );
}

const RATING_LABELS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
};

export function StarPicker({ value, onChange }) {
  const [hovered, setHovered] = useState(0);
  const active = hovered || value || 0;

  return (
    <div>
      <div className="star-picker" role="radiogroup" aria-label="Rating from 1 to 5">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= active;
          return (
            <button
              key={star}
              type="button"
              className="star-btn"
              onMouseEnter={() => setHovered(star)}
              onMouseLeave={() => setHovered(0)}
              onClick={() => onChange(star)}
              aria-label={`${star} star${star > 1 ? 's' : ''}`}
              aria-checked={value === star}
              role="radio"
            >
              <Star
                size={28}
                fill={filled ? '#f59e0b' : 'none'}
                stroke={filled ? '#f59e0b' : '#94a3b8'}
              />
            </button>
          );
        })}
        {active > 0 && (
          <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--ink)' }}>
            {active} / 5 — {RATING_LABELS[active]}
          </span>
        )}
      </div>
    </div>
  );
}
