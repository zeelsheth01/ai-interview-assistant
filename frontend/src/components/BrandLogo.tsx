interface BrandLogoProps {
  size?: number;
  className?: string;
}

export default function BrandLogo({ size = 32, className = "" }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="32" height="32" rx="8" fill="#2563EB" />
      <rect x="8.5" y="8.5" width="3.5" height="14.5" rx="1.25" fill="#FFFFFF" />
      <path
        d="M14.5 9.75C14.5 9.05964 15.0596 8.5 15.75 8.5H21.75C22.7165 8.5 23.5 9.2835 23.5 10.25V17.25C23.5 18.2165 22.7165 19 21.75 19H18L14.5 22.5V9.75Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}
