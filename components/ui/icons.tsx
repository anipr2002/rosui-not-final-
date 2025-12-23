export const roscoreIcon = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      className="size-6 shrink-0 fill-none stroke-current stroke-[1.5] [stroke-linecap:round] [stroke-linejoin:round]"
    >
      <path d="M12 2.75C6.89137 2.75 2.75 6.89137 2.75 12C2.75 17.1086 6.89137 21.25 12 21.25M12 2.75C17.1086 2.75 21.25 6.89137 21.25 12C21.25 17.1086 17.1086 21.25 12 21.25M12 2.75V21.25M21 12H3M18.5 7.5L5.5 16.5M18.5 16.5L5.5 7.5" />
    </svg>
  );
};

export const rosbagIcon = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      className="size-6 shrink-0 fill-none stroke-current stroke-[1.5] [stroke-linecap:round] [stroke-linejoin:round]"
    >
      <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z" />
      <path d="M17 21v-8H7v8M7 3v5h8" />
    </svg>
  );
};

export const visualizationIcon = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      className="size-6 shrink-0 fill-none stroke-current stroke-[1.5] [stroke-linecap:round] [stroke-linejoin:round]"
    >
      <path d="M2 12.5C2 12.5 5.5 5 12 5s10 7.5 10 7.5-3.5 7.5-10 7.5S2 12.5 2 12.5z" />
      <circle cx="12" cy="12.5" r="3" />
    </svg>
  );
};

export const healthIcon = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      className="shrink-0 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] size-6 stroke-[1.5] text-default"
    >
      <path d="M7.75 5.25L7.75 3.25M16.25 5.25L16.25 3.25M9.25 13.275L10.9 14.925L14.75 11.075M3.75 5.25L20.25 5.25L20.25 20.75L3.75 20.75L3.75 5.25Z"></path>
    </svg>
  );
};

export const aiIcon = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      className="shrink-0 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] size-6 stroke-[1.5] text-default"
    >
      <path d="M21.25 8.25V4.75H2.75V19.25H10.25M22.25 16C19.5 16 18 17.5 18 20.25C18 17.5 16.5 16 13.75 16C16.5 16 18 14.5 18 11.75C18 14.5 19.5 16 22.25 16Z"></path>
      <path d="M6 8H6.01M9 8H9.01M12 8H12.01" strokeWidth="2"></path>
    </svg>
  );
};

export const liveDashboardIcon = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      className="shrink-0 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] size-6 stroke-[1.5] text-default"
    >
      <path d="M3.75 4.5L10.25 4.5L10.25 9L3.75 9L3.75 4.5ZM13.75 16.5L20.25 16.5L20.25 21L13.75 21L13.75 16.5ZM3.75 12.5L10.25 12.5L10.25 21L3.75 21L3.75 12.5ZM13.75 4.5L20.25 4.5L20.25 13L13.75 13L13.75 4.5Z"></path>
    </svg>
  );
};

export const workflowIcon = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      className="shrink-0 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] size-6 stroke-[1.5] text-default"
    >
      <path d="M3.75 9.25V3.75M3.75 3.75H9.25M3.75 3.75L12 12M14.75 3.75H20.25M20.25 3.75V9.25M20.25 3.75L12 12M12 12V20.25"></path>
    </svg>
  );
};

export const PanelLeftOpen = ({ className }: { className?: string }) => {
  return (
    <svg
      width="14"
      height="12"
      viewBox="0 0 14 12"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        fill="currentColor"
        d="M4.8 12C3.11984 12 2.27976 12 1.63803 11.673C1.07354 11.3854 0.614601 10.9265 0.32698 10.362C0 9.72024 0 8.88016 0 7.2V4.8C0 3.11984 0 2.27976 0.32698 1.63803C0.614601 1.07354 1.07354 0.614601 1.63803 0.32698C2.27976 0 3.11984 0 4.8 0H9.2C10.8802 0 11.7202 0 12.362 0.32698C12.9265 0.614601 13.3854 1.07354 13.673 1.63803C14 2.27976 14 3.11984 14 4.8V7.2C14 8.88016 14 9.72024 13.673 10.362C13.3854 10.9265 12.9265 11.3854 12.362 11.673C11.7202 12 10.8802 12 9.2 12H4.8ZM10.1 1.5C10.9401 1.5 11.3601 1.5 11.681 1.66349C11.9632 1.8073 12.1927 2.03677 12.3365 2.31901C12.5 2.63988 12.5 3.05992 12.5 3.9V8.1C12.5 8.94008 12.5 9.36012 12.3365 9.68099C12.1927 9.96323 11.9632 10.1927 11.681 10.3365C11.3601 10.5 10.9401 10.5 10.1 10.5H9.9C9.05992 10.5 8.63988 10.5 8.31901 10.3365C8.03677 10.1927 7.8073 9.96323 7.66349 9.68099C7.5 9.36012 7.5 8.94008 7.5 8.1V3.9C7.5 3.05992 7.5 2.63988 7.66349 2.31901C7.8073 2.03677 8.03677 1.8073 8.31901 1.66349C8.63988 1.5 9.05992 1.5 9.9 1.5H10.1ZM1.96094 2.82422C1.96094 2.47904 2.24076 2.19922 2.58594 2.19922H4.08594C4.43112 2.19922 4.71094 2.47904 4.71094 2.82422C4.71094 3.1694 4.43112 3.44922 4.08594 3.44922H2.58594C2.24076 3.44922 1.96094 3.1694 1.96094 2.82422ZM2.58594 4.19531C2.24076 4.19531 1.96094 4.47513 1.96094 4.82031C1.96094 5.16549 2.24076 5.44531 2.58594 5.44531H4.08594C4.43112 5.44531 4.71094 5.16549 4.71094 4.82031C4.71094 4.47513 4.43112 4.19531 4.08594 4.19531H2.58594Z"
      />
    </svg>
  );
};

export const LogoIcon = ({
  className,
  fill,
}: {
  className?: string;
  fill?: string;
}) => {
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 30 30"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <g clip-path="url(#clip0_24_6)">
        <path
          d="M11.3793 30H2.06897C0.926307 30 0 29.0737 0 27.931V2.06897C0 0.926308 0.926307 1.90735e-06 2.06897 1.90735e-06H11.3793C12.522 1.90735e-06 13.4483 0.926308 13.4483 2.06897V27.931C13.4483 29.0737 12.522 30 11.3793 30Z"
          fill={fill}
        />
        <path
          d="M27.931 30H18.6207C17.478 30 16.5517 29.0737 16.5517 27.931V18.6207C16.5517 17.478 17.478 16.5517 18.6207 16.5517H27.931C29.0737 16.5517 30 17.478 30 18.6207V27.931C30 29.0737 29.0737 30 27.931 30Z"
          fill={fill}
        />
        <path
          d="M16.5517 11.3793C16.5517 12.522 17.478 13.4483 18.6207 13.4483H28.9655C29.5368 13.4483 30 12.9851 30 12.4138V9.31034C30 4.16834 25.8316 -2.6226e-06 20.6896 -2.6226e-06H17.5862C17.0148 -2.6226e-06 16.5517 0.463135 16.5517 1.03448V11.3793Z"
          fill={fill}
        />
      </g>
      <defs>
        <clipPath id="clip0_24_6">
          <rect
            width="30"
            height="30"
            fill="white"
            transform="matrix(1 0 0 -1 0 30)"
          />
        </clipPath>
      </defs>
    </svg>
  );
};
