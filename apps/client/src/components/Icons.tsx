import React from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

export const IconHome: React.FC<IconProps> = ({ size = 28, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M5 14.5L16 5L27 14.5V26C27 27.1 26.1 28 25 28H19.5V20.5C19.5 19.4 18.6 18.5 17.5 18.5H14.5C13.4 18.5 12.5 19.4 12.5 20.5V28H7C5.9 28 5 27.1 5 26V14.5Z"
      fill="currentColor"
    />
  </svg>
);

export const IconBack: React.FC<IconProps> = ({ size = 28, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M19.5 7L10.5 16L19.5 25"
      stroke="currentColor"
      strokeWidth="4.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconStar: React.FC<IconProps & { filled?: boolean }> = ({
  size = 24,
  filled = true,
  className,
}) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M16 3.2L19.9 11.1L28.6 12.4L22.3 18.5L23.8 27.2L16 23.1L8.2 27.2L9.7 18.5L3.4 12.4L12.1 11.1L16 3.2Z"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconPuzzle: React.FC<IconProps> = ({ size = 28, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M7 9C7 7.9 7.9 7 9 7H13C13 5.1 14.3 3.5 16 3.5C17.7 3.5 19 5.1 19 7H23C24.1 7 25 7.9 25 9V13C26.9 13 28.5 14.3 28.5 16C28.5 17.7 26.9 19 25 19V23C25 24.1 24.1 25 23 25H19C19 23.2 17.7 21.8 16 21.8C14.3 21.8 13 23.2 13 25H9C7.9 25 7 24.1 7 23V19C8.8 19 10.2 17.7 10.2 16C10.2 14.3 8.8 13 7 13V9Z"
      fill="currentColor"
    />
  </svg>
);

export const IconShapes: React.FC<IconProps> = ({ size = 28, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <circle cx="10.5" cy="11" r="6" fill="currentColor" />
    <rect x="17.5" y="16.5" width="10.5" height="10.5" rx="3" fill="currentColor" opacity="0.88" />
    <path d="M22.5 5L28 14H17L22.5 5Z" fill="currentColor" opacity="0.72" />
    <path d="M10.5 19L15 27H6L10.5 19Z" fill="currentColor" opacity="0.65" />
  </svg>
);

export const IconTrain: React.FC<IconProps> = ({ size = 28, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <rect x="5" y="11" width="19" height="12" rx="4" fill="currentColor" />
    <rect x="19" y="6" width="5" height="6" rx="1.8" fill="currentColor" />
    <rect x="8.5" y="14" width="6.5" height="5" rx="1.6" fill="#FFFFFF" opacity="0.9" />
    <circle cx="10.5" cy="25" r="3" fill="currentColor" />
    <circle cx="20.5" cy="25" r="3" fill="currentColor" />
    <circle cx="24" cy="4.5" r="2" fill="currentColor" opacity="0.55" />
    <circle cx="27.5" cy="6" r="1.5" fill="currentColor" opacity="0.4" />
  </svg>
);

export const IconBook: React.FC<IconProps> = ({ size = 28, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M5 7.5C5 6.1 6.1 5 7.5 5H14.5C15.3 5 16 5.7 16 6.5V26C16 25.2 15.1 24.5 14 24.5H7.5C6.1 24.5 5 23.4 5 22V7.5Z"
      fill="currentColor"
    />
    <path
      d="M27 7.5C27 6.1 25.9 5 24.5 5H17.5C16.7 5 16 5.7 16 6.5V26C16 25.2 16.9 24.5 18 24.5H24.5C25.9 24.5 27 23.4 27 22V7.5Z"
      fill="currentColor"
      opacity="0.82"
    />
  </svg>
);

export const IconSpeaker: React.FC<IconProps> = ({ size = 26, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M5 12.5C5 11.4 5.9 10.5 7 10.5H11L17.6 5.6C18.5 4.9 19.8 5.6 19.8 6.7V25.3C19.8 26.4 18.5 27.1 17.6 26.4L11 21.5H7C5.9 21.5 5 20.6 5 19.5V12.5Z"
      fill="currentColor"
    />
    <path d="M23.5 11.2C25.3 13 25.3 19 23.5 20.8" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M26.8 8.2C30.1 11.8 30.1 20.2 26.8 23.8" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

export const IconEye: React.FC<IconProps & { off?: boolean }> = ({ size = 24, off = false, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M3.5 16C6.4 10.8 10.9 8 16 8C21.1 8 25.6 10.8 28.5 16C25.6 21.2 21.1 24 16 24C10.9 24 6.4 21.2 3.5 16Z"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
    <circle cx="16" cy="16" r="4.2" fill="currentColor" />
    {off && <path d="M6 26L26 6" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />}
  </svg>
);

export const IconSparkle: React.FC<IconProps> = ({ size = 24, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M16 3L18.9 13.1L29 16L18.9 18.9L16 29L13.1 18.9L3 16L13.1 13.1L16 3Z"
      fill="currentColor"
    />
  </svg>
);

export const IconSnowflake: React.FC<IconProps> = ({ size = 28, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M16 4V28M5.6 10L26.4 22M26.4 10L5.6 22M13 6.5L16 9.5L19 6.5M13 25.5L16 22.5L19 25.5M7 14L10.5 13L9.5 9.5M25 18L21.5 19L22.5 22.5M25 14L21.5 13L22.5 9.5M7 18L10.5 19L9.5 22.5"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconSun: React.FC<IconProps> = ({ size = 28, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <circle cx="16" cy="16" r="7" fill="currentColor" />
    <path
      d="M16 3.5V6.5M16 25.5V28.5M3.5 16H6.5M25.5 16H28.5M7.2 7.2L9.4 9.4M22.6 22.6L24.8 24.8M24.8 7.2L22.6 9.4M9.4 22.6L7.2 24.8"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);

export const IconLock: React.FC<IconProps> = ({ size = 22, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <rect x="7" y="14" width="18" height="13" rx="4" fill="currentColor" />
    <path
      d="M11 14V10.5C11 7.7 13.2 5.5 16 5.5C18.8 5.5 21 7.7 21 10.5V14"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);

export const IconCheck: React.FC<IconProps> = ({ size = 24, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M7 16.5L13.5 23L25 10"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconRefresh: React.FC<IconProps> = ({ size = 24, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M25.5 15.5C25.5 21 21 25.5 15.5 25.5C10 25.5 5.5 21 5.5 15.5C5.5 10 10 5.5 15.5 5.5C19 5.5 22 7.3 23.8 10"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M24.5 5.5V11H19"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconNext: React.FC<IconProps> = ({ size = 26, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M12.5 7L21.5 16L12.5 25"
      stroke="currentColor"
      strokeWidth="4.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconMoon: React.FC<IconProps> = ({ size = 44, className }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <path
      d="M34.8 29.6C32.4 30.8 29.7 31.4 26.8 31.4C17.8 31.4 10.6 24.2 10.6 15.2C10.6 11.7 11.7 8.4 13.6 5.8C7.8 8.3 4 14 4 20.6C4 29.9 11.6 37.5 20.9 37.5C27 37.5 32.3 34.3 34.8 29.6Z"
      fill="currentColor"
    />
    <path d="M36 9L37.4 13.6L42 15L37.4 16.4L36 21L34.6 16.4L30 15L34.6 13.6L36 9Z" fill="#FFE082" />
  </svg>
);

export const IconSettings: React.FC<IconProps> = ({ size = 24, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M13.3 4.5C13.7 3.5 14.8 3 16 3C17.2 3 18.3 3.5 18.7 4.5L19.4 6.2C20.3 6.5 21.1 7 21.9 7.6L23.7 7.1C24.7 6.8 25.8 7.3 26.4 8.3L27.5 10.2C28.1 11.2 27.9 12.4 27.1 13.1L25.7 14.3C25.8 14.9 25.9 15.4 25.9 16C25.9 16.6 25.8 17.1 25.7 17.7L27.1 18.9C27.9 19.6 28.1 20.8 27.5 21.8L26.4 23.7C25.8 24.7 24.7 25.2 23.7 24.9L21.9 24.4C21.1 25 20.3 25.5 19.4 25.8L18.7 27.5C18.3 28.5 17.2 29 16 29C14.8 29 13.7 28.5 13.3 27.5L12.6 25.8C11.7 25.5 10.9 25 10.1 24.4L8.3 24.9C7.3 25.2 6.2 24.7 5.6 23.7L4.5 21.8C3.9 20.8 4.1 19.6 4.9 18.9L6.3 17.7C6.2 17.1 6.1 16.6 6.1 16C6.1 15.4 6.2 14.9 6.3 14.3L4.9 13.1C4.1 12.4 3.9 11.2 4.5 10.2L5.6 8.3C6.2 7.3 7.3 6.8 8.3 7.1L10.1 7.6C10.9 7 11.7 6.5 12.6 6.2L13.3 4.5Z"
      fill="currentColor"
    />
    <circle cx="16" cy="16" r="5" fill="#FFFFFF" />
  </svg>
);

export const IconPlus: React.FC<IconProps> = ({ size = 22, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path d="M16 6V26M6 16H26" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
  </svg>
);

export const IconClose: React.FC<IconProps> = ({ size = 22, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path d="M8 8L24 24M24 8L8 24" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" />
  </svg>
);

export const IconTrash: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path d="M6 9H26M12 9V6.5C12 5.7 12.7 5 13.5 5H18.5C19.3 5 20 5.7 20 6.5V9" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M9 9L10.4 25C10.5 26.1 11.4 27 12.5 27H19.5C20.6 27 21.5 26.1 21.6 25L23 9" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconMic: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <rect x="11" y="4" width="10" height="15" rx="5" fill="currentColor" />
    <path d="M7 15C7 20 11 23.5 16 23.5C21 23.5 25 20 25 15M16 23.5V28M11.5 28H20.5" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

export const IconPhoto: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="6" width="24" height="20" rx="4" stroke="currentColor" strokeWidth="2.8" />
    <circle cx="11.5" cy="13" r="2.5" fill="currentColor" />
    <path d="M6 23L13 16.5L18.5 21.5L22.5 18L26.5 22.5" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconDownload: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path d="M16 5V20M16 20L10 14M16 20L22 14" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M6 24.5H26" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
  </svg>
);
