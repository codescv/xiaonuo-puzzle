import React from 'react';
import type { WorldId } from '../data/types';
import { IconClose } from './Icons';

interface MilestoneModalProps {
  open: boolean;
  worldId: WorldId;
  imageSrc: string;
  imageAlt: string;
  isSprite?: boolean;
  progressText: string;
  headlinePrefix: string;
  highlightText: string;
  subtitle?: string;
  ctaLabel: string;
  onCta: () => void;
  onClose: () => void;
}

/**
 * Duolingo-inspired milestone unlock celebration card:
 * - Cute 2D peeking mascot on top of a thick soft-bezel rounded preview frame
 * - Chunky bright blue pill progress bar (e.g. "4 / 4")
 * - Warm encouraging headline + full-width tactile 3D bottom-lip CTA button
 */
export const MilestoneModal: React.FC<MilestoneModalProps> = ({
  open,
  worldId,
  imageSrc,
  imageAlt,
  isSprite = false,
  progressText,
  headlinePrefix,
  highlightText,
  subtitle,
  ctaLabel,
  onCta,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="duo-milestone-backdrop"
      role="dialog"
      aria-modal="true"
      data-testid="milestone-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="duo-milestone-sheet">
        <button
          type="button"
          className="duo-milestone-close"
          aria-label="Close Celebration"
          data-testid="milestone-close-btn"
          onClick={onClose}
        >
          <IconClose size={22} />
        </button>

        <div className="duo-milestone-body">
          {/* Adorable flat 2D peeking mascot character (Duolingo signature!) */}
          <div className={`duo-peeking-mascot ${worldId}`} aria-hidden="true">
            {worldId === 'ice' ? (
              <svg width="92" height="68" viewBox="0 0 92 68" fill="none">
                <circle cx="46" cy="10" r="8" fill="#FFFFFF" stroke="#384C63" strokeWidth="3" />
                <path d="M22 36C22 20 32 12 46 12C60 12 70 20 70 36H22Z" fill="#59B2FF" stroke="#384C63" strokeWidth="3" />
                <rect x="17" y="30" width="58" height="11" rx="5.5" fill="#9ED6FF" stroke="#384C63" strokeWidth="3" />
                <circle cx="46" cy="54" r="22" fill="#FFFFFF" stroke="#384C63" strokeWidth="3" />
                <circle cx="38" cy="49" r="3.2" fill="#384C63" />
                <circle cx="54" cy="49" r="3.2" fill="#384C63" />
                <path d="M46 53L55 56L46 58Z" fill="#FF9832" stroke="#384C63" strokeWidth="2" strokeLinejoin="round" />
                <circle cx="32" cy="55" r="4" fill="#FFB4C8" />
                <circle cx="60" cy="55" r="4" fill="#FFB4C8" />
              </svg>
            ) : (
              <svg width="92" height="68" viewBox="0 0 92 68" fill="none">
                <path d="M26 36L22 10L40 24Z" fill="#59B2FF" stroke="#384C63" strokeWidth="3" strokeLinejoin="round" />
                <path d="M66 36L70 10L52 24Z" fill="#59B2FF" stroke="#384C63" strokeWidth="3" strokeLinejoin="round" />
                <rect x="20" y="24" width="52" height="44" rx="18" fill="#70C6FF" stroke="#384C63" strokeWidth="3" />
                <ellipse cx="46" cy="54" rx="16" ry="11" fill="#FFE08C" />
                <circle cx="37" cy="42" r="4" fill="#384C63" />
                <circle cx="55" cy="42" r="4" fill="#384C63" />
                <ellipse cx="46" cy="49" rx="5" ry="3.5" fill="#384C63" />
                <path d="M40 57Q46 62 52 57" stroke="#384C63" strokeWidth="3" strokeLinecap="round" />
              </svg>
            )}
          </div>

          {/* Rounded thick-bezel showcase frame */}
          <div className={`duo-showcase-frame ${worldId} ${isSprite ? 'sprite-showcase' : ''}`}>
            <img src={imageSrc} alt={imageAlt} draggable={false} />
          </div>

          {/* Chunky Duolingo progress pill */}
          <div className="duo-progress-pill" aria-label={progressText}>
            <span>{progressText}</span>
          </div>

          {/* Joyful headline */}
          <h3 className="duo-milestone-title">
            {headlinePrefix}{' '}
            <span className="duo-milestone-highlight">{highlightText}</span>!
          </h3>
          {subtitle && <div className="duo-milestone-sub">{subtitle}</div>}
        </div>

        {/* Full-width tactile Duolingo 3D bottom-lip CTA */}
        <button
          type="button"
          className="duo-cta-btn"
          data-testid="milestone-cta-btn"
          onClick={onCta}
        >
          {ctaLabel}
        </button>
      </div>
    </div>
  );
};
