import type { SVGProps } from "react";

type ScribeMarkProps = SVGProps<SVGSVGElement> & {
  inverse?: boolean;
};

/**
 * The Scribe Log mark: two record-page strokes form an S around a gold
 * continuity point. It stays intentionally simple so it survives at favicon
 * size as well as in the large landing-page seal.
 */
export function ScribeMark({ inverse = false, className, ...props }: ScribeMarkProps) {
  const primary = inverse ? "#f5f7f2" : "#173f35";

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      fill="none"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <path
        d="M48.5 14.5C43.7 9.5 34 8.6 25.3 11.4c-9.2 3-12.9 11.2-8.6 16.6 3.1 3.9 9.2 5.1 16.3 6.2 7.3 1.1 12.1 2.6 13.2 6.5 1.5 5-4.1 9.7-10.9 11.2-7.8 1.8-16.2-.4-20.3-5.1"
        stroke={primary}
        strokeWidth="8.5"
        strokeLinecap="round"
      />
      <path d="m49.4 9.7 7.4 1.5-4.3 6.2Z" fill={primary} />
      <path d="m14.5 54.3-7.3-1.5 4.2-6.2Z" fill={primary} />
      <circle cx="32.5" cy="34" r="3.8" fill="#d6ad58" />
    </svg>
  );
}
