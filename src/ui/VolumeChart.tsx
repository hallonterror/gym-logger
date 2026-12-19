import { useState } from 'react';
import { LayoutChangeEvent, View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';

import { Bucket, Granularity } from '@/domain/progress';
import { formatVolume, Unit } from '@/domain/units';
import { useTheme } from './theme';

const HEIGHT = 150;
const PAD = { top: 16, right: 4, bottom: 20, left: 4 };

function label(date: Date, kind: Granularity, spansYears: boolean): string {
  if (kind === 'month') {
    return date.toLocaleDateString(
      undefined,
      spansYears ? { month: 'short', year: '2-digit' } : { month: 'short' },
    );
  }
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

/** Volume bars for a range; empty weeks/months are shown as gaps. */
export function VolumeChart({
  buckets,
  kind,
  unit,
}: {
  buckets: Bucket[];
  kind: Granularity;
  unit: Unit;
}) {
  const colors = useTheme();
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const max = Math.max(...buckets.map((b) => b.volume), 1);
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const slot = buckets.length ? plotW / buckets.length : 0;
  const barW = Math.max(2, Math.min(28, slot * 0.7));
  const spansYears =
    buckets.length > 0 &&
    buckets[0].start.getFullYear() !== buckets[buckets.length - 1].start.getFullYear();
  // Label the first and last bar, plus one in the middle when there is room.
  const labelled = new Set([0, buckets.length - 1]);
  if (buckets.length > 4) labelled.add(Math.floor((buckets.length - 1) / 2));

  return (
    <View onLayout={onLayout} style={{ height: HEIGHT }}>
      {width > 0 && buckets.length > 0 ? (
        <Svg width={width} height={HEIGHT}>
          <Line
            x1={PAD.left}
            x2={width - PAD.right}
            y1={PAD.top + plotH}
            y2={PAD.top + plotH}
            stroke={colors.border}
          />
          <SvgText x={PAD.left} y={11} fontSize={11} fill={colors.muted}>
            {formatVolume(max, unit)}
          </SvgText>
          {buckets.map((b, i) => {
            const h = (b.volume / max) * plotH;
            const x = PAD.left + i * slot + (slot - barW) / 2;
            return (
              <Rect
                key={b.start.getTime()}
                x={x}
                y={PAD.top + plotH - h}
                width={barW}
                height={h}
                rx={2}
                fill={colors.accent}
              />
            );
          })}
          {[...labelled].map((i) => (
            <SvgText
              key={`l${i}`}
              x={PAD.left + i * slot + slot / 2}
              y={HEIGHT - 5}
              fontSize={11}
              fill={colors.muted}
              textAnchor={i === 0 ? 'start' : i === buckets.length - 1 ? 'end' : 'middle'}
            >
              {label(buckets[i].start, kind, spansYears)}
            </SvgText>
          ))}
        </Svg>
      ) : null}
    </View>
  );
}
