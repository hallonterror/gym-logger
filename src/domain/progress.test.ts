import { session, squat } from './fixtures';
import { exerciseProgress, inRange, volumeBuckets } from './progress';
import { kg } from './weight';

const now = new Date(2026, 11, 19, 12); // Sat 19 Dec 2026, local time
const local = (m: number, d: number) => new Date(2026, m, d, 18).toISOString();

describe('volumeBuckets', () => {
  const sessions = [
    session('a', 'A', local(8, 1), ['done']), // 1 Sep: outside 3 months
    session('b', 'A', local(10, 30), ['done']), // Mon 30 Nov
    session('c', 'A', local(11, 2), ['done']), // Wed 2 Dec, same week
    session('d', 'A', local(11, 14), ['done', 'done']), // Mon 14 Dec
  ];

  it('has one bar per workout for the last month', () => {
    const bars = volumeBuckets(sessions, 'month', now);
    expect(bars.map((b) => b.volume)).toEqual([kg(300), kg(300), kg(600)]);
  });

  it('has one bar per week for 3 months, including empty weeks', () => {
    const bars = volumeBuckets(sessions, 'quarter', now);
    expect(bars.length).toBeGreaterThanOrEqual(13);
    expect(bars.every((b) => b.start.getDay() === 1)).toBe(true);
    const nonEmpty = bars.filter((b) => b.workouts > 0);
    expect(nonEmpty.map((b) => [b.start.getMonth(), b.start.getDate(), b.workouts])).toEqual([
      [10, 30, 2],
      [11, 14, 1],
    ]);
    expect(bars.find((b) => b.start.getMonth() === 11 && b.start.getDate() === 7)!.volume).toBe(0);
  });

  it('has one bar per month from the first workout for all time', () => {
    const bars = volumeBuckets(sessions, 'all', now);
    expect(bars.map((b) => b.start.getMonth())).toEqual([8, 9, 10, 11]);
    expect(bars.map((b) => b.workouts)).toEqual([1, 0, 1, 2]);
  });

  it('has twelve or thirteen monthly bars for a year', () => {
    const bars = volumeBuckets(sessions, 'year', now);
    expect(bars.length).toBeGreaterThanOrEqual(12);
    expect(bars.length).toBeLessThanOrEqual(13);
  });
});

describe('exerciseProgress', () => {
  it('reports change over the range and sorts by most recently done', () => {
    const bench = { ...squat, id: 'bench', name: 'Bench', weight: kg(50) };
    const current = { ...squat, weight: kg(70) };
    const sessions = [
      session('a', 'A', local(8, 1), ['done'], kg(50)),
      session('b', 'A', local(11, 1), ['done'], kg(62.5)),
      session('c', 'A', local(11, 10), ['done'], kg(45), 'bench'),
      session('d', 'A', local(11, 15), ['done'], kg(67.5)),
    ];
    const month = exerciseProgress([bench, current], sessions, 'month', now);
    expect(month.map((p) => [p.exercise.id, p.points.length, p.change])).toEqual([
      ['squat', 2, kg(7.5)],
      ['bench', 1, kg(5)],
    ]);
    const all = exerciseProgress([current], sessions, 'all', now);
    expect(all[0].change).toBe(kg(20));
  });

  it('has no change for exercises not done in the range', () => {
    const [p] = exerciseProgress([squat], [], 'month', now);
    expect(p.change).toBeUndefined();
    expect(inRange(local(0, 1), 'all', now)).toBe(true);
  });
});
