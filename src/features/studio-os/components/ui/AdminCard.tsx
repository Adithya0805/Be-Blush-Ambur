import React from 'react';

interface AdminCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const PADDING_MAP = {
  none: '',
  sm: 'p-3.5',
  md: 'p-4 sm:p-5',
  lg: 'p-5 sm:p-6',
};

export const AdminCard: React.FC<AdminCardProps> = ({
  children,
  className = '',
  padding = 'md',
  ...rest
}) => {
  return (
    <div
      className={`studio-os-card shadow-[0_1px_2px_rgba(6,38,25,0.04)] ${PADDING_MAP[padding]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};
