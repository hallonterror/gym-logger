import Svg, { Circle, Polyline } from 'react-native-svg';

import { useTheme } from './theme';

/** A tiny trend line of weights (oldest first). */
export function Sparkline({
  values,
  width = 72,
  height = 26,
}: {
  values: number[];
  width?: number;
  height?: number;
}) {
  const colors = useTheme();
  if (values.length === 0) return <Svg width={width} height={height} />;
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const x = (i: number) =>
    values.length === 1 ? width / 2 : 2 + (i / (values.length - 1)) * (width - 4);
  const y = (v: number) => height - 3 - ((v - min) / span) * (height - 6);
  const last = values.length - 1;
  return (
    <Svg width={width} height={height}>
      {values.length > 1 ? (
        <Polyline
          points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
          fill="none"
          stroke={colors.accent}
          strokeWidth={1.5}
        />
      ) : null}
      <Circle cx={x(last)} cy={y(values[last])} r={2.5} fill={colors.accent} />
    </Svg>
  );
}
