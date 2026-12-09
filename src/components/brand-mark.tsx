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
  const upperPage = inverse ? "#f5f7f2" : "#173f35";
  const upperDetail = inverse ? "#173f35" : "#f5f7f2";

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      fill="none"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <path fill={upperPage} d="M55 3C47.2 9.6 37.4 11.7 27.2 14.3 15.2 17.3 8 23 9 31.2c.9 7.1 7.7 11.2 15.9 10.9 6.8-.2 12.1-3.6 16.7-8.1l-7.3-5.1c-3.4 3.2-6.7 4.9-9.9 4.8-3-.1-4.8-1.8-4.2-4.3.7-3.1 4.8-5.4 10.9-7L50 17.2v12.1l5-5.8V3Z" />
      <path d="M29 25.5c5.2-2.9 10.1-4.6 15.2-5.7M31.4 29.5c4.8-2.4 9-3.7 13-4.5" stroke={upperDetail} strokeWidth="1.7" strokeLinecap="round" />
      <path fill="#d6ad58" d="M9 61c7.8-6.6 17.6-8.7 27.8-11.3C48.8 46.7 56 41 55 32.8c-.9-7.1-7.7-11.2-15.9-10.9-6.8.2-12.1 3.6-16.7 8.1l7.3 5.1c3.4-3.2 6.7-4.9 9.9-4.8 3 .1 4.8 1.8 4.2 4.3-.7 3.1-4.8 5.4-10.9 7L14 46.8V34.7l-5 5.8V61Z" />
      <path d="M35 38.5c-5.2 2.9-10.1 4.6-15.2 5.7M32.6 34.5c-4.8 2.4-9 3.7-13 4.5" stroke="#173f35" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="32" cy="32" r="4.2" fill="#d6ad58" />
    </svg>
  );
}
