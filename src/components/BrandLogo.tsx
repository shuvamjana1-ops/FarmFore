import React from 'react';

interface BrandLogoProps {
  onClick?: () => void;
  size?: 'sm' | 'md';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ onClick, size = 'md' }) => {
  const iconDim = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

  const content = (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        className={iconDim}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="11" fill="#174D38" stroke="#5EBE97" strokeOpacity="0.4" strokeWidth="1.2" />
        <path
          d="M11 26.5C11 18 17.5 11.5 27.5 10.5C27 20 21.5 26.5 13.5 27.2"
          fill="#5EBE97"
        />
        <path
          d="M12.5 28.5C16 24.5 20 20.5 26 16"
          stroke="#071D16"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M13 30.8H28"
          stroke="#D6F7E8"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>
      <span className={`font-display font-semibold tracking-tight text-[#D6F7E8] ${textSize}`}>
        FarmFore
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] rounded-lg"
      >
        {content}
      </button>
    );
  }

  return content;
};
