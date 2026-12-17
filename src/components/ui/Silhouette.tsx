import type { ShoeType } from '@/data/types';

/**
 * Line-art shoe silhouettes used while original photography is pending.
 * Deliberately generic (not a depiction of any real product) and always labelled
 * "Зураг удахгүй" — never presented as product photography.
 */
export type Shape = 'heel' | 'ankle' | 'tall' | 'sneaker' | 'low';

export const SHAPE_FOR: Record<ShoeType, Shape> = {
  heels: 'heel', boots: 'tall', 'ankle-boots': 'ankle', 'winter-boots': 'tall', sneakers: 'sneaker', sport: 'sneaker', loafers: 'low', dress: 'low', flats: 'low', kids: 'sneaker',
};

const PATHS: Record<Shape, { body: string; details: string[] }> = {
  heel: {
    body: 'M12 85C14 80 30 76 52 74C70 72 84 71 96 72C116 74 138 66 156 56C162 54 167 58 167 65C167 70 166 74 163 77L162 100L157 100L151 81C136 82 112 86 92 89C74 92 52 93 34 92C20 91 12 89 12 85Z',
    details: ['M156.5 97h5.5', 'M20 88C40 88 70 86 92 84'],
  },
  ankle: {
    body: 'M12 90C10 84 16 79 30 77C52 74 74 70 88 62C95 58 98 50 98 40L99 16L156 13L159 60C160 70 164 77 168 82L168 96L22 96C15 96 12 94 12 90Z',
    details: ['M12 90H168', 'M141 90V96', 'M121 18C123 34 126 47 129 57M141 17C139 34 136 47 133 57'],
  },
  tall: {
    body: 'M12 90C10 84 16 79 30 77C52 74 74 70 88 62C95 58 98 50 98 40L99 4L152 3L157 60C158 70 164 77 168 82L168 96L22 96C15 96 12 94 12 90Z',
    details: ['M12 90H168', 'M141 90V96', 'M149 8L153 74'],
  },
  sneaker: {
    body: 'M14 92C8 86 10 76 26 73C44 70 62 68 74 64C88 58 100 48 114 42C122 39 128 41 134 44C142 47 150 40 160 40C170 41 176 52 178 66L180 86C180 92 176 96 170 96L22 96C18 96 16 95 14 92Z',
    details: ['M11 84C60 85 120 84 180 82', 'M92 56l8 7M102 50l8 7M112 45l7 6', 'M160 41L166 50'],
  },
  low: {
    body: 'M12 90C10 84 16 80 30 78C54 75 78 72 94 66C104 62 112 58 126 57L150 56C160 56 166 62 168 70L170 84L170 96L22 96C15 96 12 94 12 90Z',
    details: ['M12 90H170', 'M144 90V96', 'M40 77C50 68 72 63 94 66'],
  },
};

export function Silhouette({ shape, fill, className, stroke = 'currentColor' }: { shape: Shape; fill?: string; className?: string; stroke?: string }) {
  const p = PATHS[shape];
  return (
    <svg viewBox="0 0 190 104" className={className} fill="none" aria-hidden>
      <path d={p.body} fill={fill ?? 'none'} fillOpacity={fill ? 0.2 : 0} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
      {p.details.map((d, i) => <path key={i} d={d} stroke={stroke} strokeWidth="1" strokeLinecap="round" opacity="0.7" />)}
    </svg>
  );
}
