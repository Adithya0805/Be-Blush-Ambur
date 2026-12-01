import React from 'react';

interface BrandMarkProps {
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'w-8 h-8' }) => {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="20" cy="20" r="19" fill="#ffd9dd" fillOpacity="0.55" stroke="#8a4853" strokeWidth="1.2" />
      <path
        d="M20 8.5C22.4 13 26.5 16 26.5 21.5C26.5 25.4 23.6 28.5 20 28.5C16.4 28.5 13.5 25.4 13.5 21.5C13.5 16 17.6 13 20 8.5Z"
        fill="#8a4853"
        fillOpacity="0.9"
      />
      <path
        d="M11 17.5C14.8 18.2 17.8 21.2 18.5 25.8C14.2 25.4 10.8 22.1 11 17.5Z"
        fill="#a6606b"
        fillOpacity="0.75"
      />
      <path
        d="M29 17.5C25.2 18.2 22.2 21.2 21.5 25.8C25.8 25.4 29.2 22.1 29 17.5Z"
        fill="#a6606b"
        fillOpacity="0.75"
      />
      <circle cx="20" cy="31.5" r="1.4" fill="#346a35" />
    </svg>
  );
};
