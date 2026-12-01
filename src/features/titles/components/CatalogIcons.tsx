/** Figma Catalog row-action icons (Icon/Flat — edit-02 line). */

type CatalogIconProps = {
  size?: number;
  className?: string;
};

export function CatalogEditIcon({ size = 16, className }: CatalogIconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 35 35"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      focusable="false"
    >
      <path
        fill="currentColor"
        fillRule="evenodd"
        clipRule="evenodd"
        d="M23.2494 1.98731C25.8991 -0.662438 30.196 -0.662436 32.8458 1.98731C35.4954 4.63707 35.4955 8.93396 32.8458 11.5837L13.6298 30.7997C13.4273 31.0021 13.1798 31.1549 12.9083 31.2455L2.42746 34.7385C1.7649 34.9593 1.03429 34.7864 0.540411 34.2927C0.0465292 33.7988 -0.12626 33.0682 0.0946107 32.4056L3.58761 21.9248C3.67814 21.6532 3.83099 21.4057 4.03341 21.2033L23.2494 1.98731ZM6.94992 23.5039L4.75851 30.0746L11.3291 27.8831L24.5671 14.647L20.1861 10.266L6.94992 23.5039ZM30.2372 4.59587C29.0277 3.38638 27.0675 3.38638 25.858 4.59587L22.7946 7.65919L27.1739 12.0384L30.2372 8.97511C31.4466 7.76565 31.4466 5.80538 30.2372 4.59587Z"
      />
    </svg>
  );
}
