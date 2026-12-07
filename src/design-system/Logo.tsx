import Svg, { Circle, Path, Rect } from 'react-native-svg';

// The Macro mark, the same drawing as the app icon (scripts/make-icons.mjs):
// a ring split into carbo, proteína and gordura around a plate.

const BG = '#1F1D1A';

/** Thick arc between radii, angles in degrees clockwise from the top. */
function arcPath(inner: number, outer: number, a: number, b: number): string {
  const pt = (r: number, deg: number) => {
    const rad = (deg * Math.PI) / 180;
    return `${(50 + r * Math.sin(rad)).toFixed(2)} ${(50 - r * Math.cos(rad)).toFixed(2)}`;
  };
  const large = b - a > 180 ? 1 : 0;
  return [
    `M ${pt(outer, a)}`,
    `A ${outer} ${outer} 0 ${large} 1 ${pt(outer, b)}`,
    `L ${pt(inner, b)}`,
    `A ${inner} ${inner} 0 ${large} 0 ${pt(inner, a)}`,
    'Z',
  ].join(' ');
}

export function Logo({ size = 64 }: { size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      accessibilityRole="image"
      accessibilityLabel="Macro"
    >
      <Rect width={100} height={100} rx={22} fill={BG} />
      <Path d={arcPath(25, 36, 8, 152)} fill="#F5C98C" />
      <Path d={arcPath(25, 36, 164, 248)} fill="#B9D0A8" />
      <Path d={arcPath(25, 36, 260, 352)} fill="#E2CBE6" />
      <Circle cx={50} cy={50} r={15} fill="#FBF8F3" />
    </Svg>
  );
}
