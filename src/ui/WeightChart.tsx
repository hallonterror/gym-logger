import { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';

import { HistoryPoint } from '@/domain/log';
import { fromGrams, Unit } from '@/domain/units';
import { Palette, useThemed } from './theme';

const HEIGHT = 170;
const PAD = { top: 12, right: 12, bottom: 22, left: 40 };

/** A "nice" step for about four gridlines over `range`. */
function niceStep(range: number): number {
  const raw = range / 4 || 1;
  const pow = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw;
}

/** Working weight over time; dots are green when every set succeeded, red when not. */
export function WeightChart({ points, unit }: { points: HistoryPoint[]; unit: Unit }) {
  const { colors, styles } = useThemed(makeStyles);
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  if (points.length === 0) {
    return <Text style={styles.empty}>No logged workouts with this exercise yet.</Text>;
  }

  const values = points.map((p) => fromGrams(p.weight, unit));
  const times = points.map((p) => new Date(p.at).getTime());
  const step = niceStep(Math.max(...values) - Math.min(...values));
  const yMin = Math.floor(Math.min(...values) / step) * step - (points.length === 1 ? step : 0);
  const yMax = Math.ceil(Math.max(...values) / step) * step + (points.length === 1 ? step : 0);
  const ySpan = yMax - yMin || 1;
  const tMin = Math.min(...times);
  const tSpan = Math.max(...times) - tMin;

  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (t: number) => PAD.left + (tSpan ? ((t - tMin) / tSpan) * plotW : plotW / 2);
  const y = (v: number) => PAD.top + (1 - (v - yMin) / ySpan) * plotH;

  const grid: number[] = [];
  for (let v = yMin; v <= yMax + 1e-9; v += step) grid.push(Number(v.toFixed(3)));
  const label = (t: number) =>
    new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

  return (
    <View onLayout={onLayout} style={{ height: HEIGHT }}>
      {width > 0 ? (
        <Svg width={width} height={HEIGHT}>
          {grid.map((v) => (
            <Line
              key={`g${v}`}
              x1={PAD.left}
              x2={width - PAD.right}
              y1={y(v)}
              y2={y(v)}
              stroke={colors.border}
              strokeWidth={1}
            />
          ))}
          {grid.map((v) => (
            <SvgText
              key={`l${v}`}
              x={PAD.left - 6}
              y={y(v) + 4}
              fontSize={11}
              fill={colors.muted}
              textAnchor="end"
            >
              {v}
            </SvgText>
          ))}
          <SvgText x={PAD.left} y={HEIGHT - 6} fontSize={11} fill={colors.muted}>
            {label(tMin)}
          </SvgText>
          {tSpan ? (
            <SvgText
              x={width - PAD.right}
              y={HEIGHT - 6}
              fontSize={11}
              fill={colors.muted}
              textAnchor="end"
            >
              {label(tMin + tSpan)}
            </SvgText>
          ) : null}
          <Polyline
            points={points.map((p, i) => `${x(times[i])},${y(values[i])}`).join(' ')}
            fill="none"
            stroke={colors.accent}
            strokeWidth={2}
          />
          {points.map((p, i) => (
            <Circle
              key={p.sessionId}
              cx={x(times[i])}
              cy={y(values[i])}
              r={points.length > 40 ? 2.5 : 4}
              fill={
                p.outcome === 'success'
                  ? colors.success
                  : p.outcome === 'missed'
                    ? colors.danger
                    : colors.muted
              }
            />
          ))}
        </Svg>
      ) : null}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    empty: { color: colors.muted, paddingVertical: 12 },
  });
