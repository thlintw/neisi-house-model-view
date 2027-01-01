import { For, Show } from 'solid-js';
import { centimetres, ping, SHORTEST, type Edge, type Entries, type Entry, type FloorPlan, type Space } from './spaces';

interface Props {
  plan: FloorPlan;
  entries: Entries;
  onWrite: (id: string, key: keyof Entry, value: string) => void;
}

const units = (value: number) => `calc(var(--unit) * ${value})`;
/** Distance of a dimension line from the wall. */
const INSET = 20;

/** A dimension line outside: its ends, and whether its field is turned along it. */
function outside({ out, from, to }: Edge, [width]: FloorPlan['size']) {
  const upright = out === 'left' || out === 'right';
  // There is little room beside the plan, so the numbers there stand upright.
  const turned = upright && (from[0] === 0 || from[0] > width - 5);
  const gap = (upright && !turned ? 38 : 24) * (out === 'left' || out === 'up' ? -1 : 1);
  const [x1, y1, x2, y2] = upright ? [from[0] + gap, from[1], from[0] + gap, to[1]] : [from[0], from[1] + gap, to[0], from[1] + gap];
  const arrows = upright ? `m-3 -5l3 5l3 -5M${x1 - 3} ${y1 + 7}l3 -5l3 5` : `m-5 -3l5 3l-5 3M${x1 + 7} ${y1 - 3}l-5 3l5 3`;
  const line = upright ? `M${x1} ${y1 + 2}V${y2 - 2}${arrows}` : `M${x1 + 2} ${y1}H${x2 - 2}${arrows}`;
  // Thin lines from the corners of the wall.
  const guides = upright ? `M${from[0]} ${y1}H${x1 + gap / 5}M${from[0]} ${y2}H${x1 + gap / 5}` : `M${x1} ${from[1]}V${y1 + gap / 5}M${x2} ${from[1]}V${y1 + gap / 5}`;
  return { turned, line, guides, x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
}

const LABELS = { width: '寬', length: '長' };

/** One floor: the redrawn plan, with a field on the dimension line along the top and the left of each space. */
export function Floor(props: Props) {
  const { title, size, outline, spaces, edges, walls, doors, stairs, dashed } = props.plan;

  function field(space: Space | Edge, key: keyof Entry, x: string, y: string, label = LABELS[key], turned = false) {
    const value = () => props.entries[space.id]?.[key] ?? '';
    const wrong = () => !!value().trim() && (centimetres(value()) ?? 0) < SHORTEST;
    return (
      <input
        inputmode="decimal"
        enterkeyhint="next"
        autocomplete="off"
        placeholder={label}
        title={wrong() ? '請填公分' : undefined}
        aria-label={`${title}${space.name}${label}，公分`}
        aria-invalid={wrong() ? 'true' : undefined}
        class={[
          'absolute h-[22px] w-[46px] max-wide:w-[42px] -translate-x-1/2 -translate-y-1/2 rounded-md border text-center text-[16px] leading-none tabular-nums outline-none placeholder:text-[13px] placeholder:text-muted/70 focus:z-10 focus:border-accent focus:bg-white focus:ring-3 focus:ring-accent/25',
          // Level while typing.
          turned && '-rotate-90 focus:rotate-0',
          wrong() ? 'border-[#c0392b] bg-[#fdecea] text-[#c0392b]' : centimetres(value()) ? 'border-transparent bg-white font-bold text-accent' : 'border-dashed border-muted/60 bg-white hover:border-accent',
        ]}
        style={{ left: x, top: y }}
        value={value()}
        onInput={(e) => props.onWrite(space.id, key, e.currentTarget.value)}
        onFocus={(e) => e.currentTarget.select()}
      />
    );
  }

  return (
    <section aria-label={title} class="shrink-0">
      <h2 class="mb-9 text-center text-[15px] font-bold">{title}</h2>
      <div class="relative" style={{ width: units(size[0]), height: units(size[1]) }}>
        <svg viewBox={`0 0 ${size.join(' ')}`} class="absolute inset-0 h-full w-full overflow-visible" fill="none" aria-hidden="true">
          <path d={outline} fill="#ffffff" />
          <For each={spaces}>
            {({ id, box: [left, top, right, bottom], outdoor }) => (
              <rect
                x={left}
                y={top}
                width={right - left}
                height={bottom - top}
                class="transition-colors"
                fill={ping(props.entries[id]) ? '#d3e8df' : outdoor ? '#eef2e4' : 'none'}
              />
            )}
          </For>
          <For each={stairs}>
            {({ box: [left, top, right, bottom], up }) => {
              const step = (right - left) / 7;
              const middle = (top + bottom) / 2;
              const [from, to, head] = up === 'left' ? [right - 14, left + 14, 8] : [left + 14, right - 14, -8];
              return (
                <path
                  d={`M${left} ${top}H${right}V${bottom}H${left}Z${[1, 2, 3, 4, 5, 6].map((i) => `M${left + i * step} ${top}V${bottom}`).join('')}M${from} ${middle}H${to}m${head} -5l${-head} 5l${head} 5`}
                  stroke="#c9d0cb"
                />
              );
            }}
          </For>
          <path d={dashed} stroke="#7f9a78" stroke-width="2.5" stroke-dasharray="9 6" />
          <path d={doors} stroke="#8a9893" stroke-width="1.5" />
          <For each={spaces}>
            {({ box: [left, top, right, bottom] }) => (
              <path
                d={`M${left + 7} ${top + INSET}H${right - 7}m-5 -3l5 3l-5 3M${left + 12} ${top + INSET - 3}l-5 3l5 3M${left + INSET} ${top + 7}V${bottom - 7}m-3 -5l3 5l3 -5M${left + INSET - 3} ${top + 12}l3 -5l3 5`}
                stroke="#a9b8b1"
              />
            )}
          </For>
          <For each={edges}>
            {(edge) => {
              const { line, guides } = outside(edge, size);
              return (
                <>
                  <path d={guides} stroke="#c3cdc7" />
                  <path d={line} stroke="#8ea199" />
                </>
              );
            }}
          </For>
          <path d={walls} stroke="#213a37" stroke-width="5" stroke-linecap="square" />
        </svg>
        <For each={spaces}>
          {(space) => {
            const [left, top, right, bottom] = space.box;
            const narrow = right - left < 130;
            const low = !narrow && bottom - top < 130;
            const centre = units((left + right) / 2);
            const row = low ? `calc(${units(bottom)} - 15px)` : narrow && bottom - top < 130 ? `calc(${units(top + INSET)} + 23px)` : units((top + bottom) / 2);
            // Keep the name clear of the field at the left wall.
            const shift = narrow ? 0 : Math.min(18, Math.max(0, (230 - right + left) / 2));
            return (
              <div role="group" aria-label={`${title}${space.name}`}>
                {field(space, 'width', centre, units(top + INSET))}
                {field(space, 'length', narrow ? centre : `calc(${units(left)} + 28px)`, row)}
                <p
                  class="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-center text-[13px] leading-tight whitespace-nowrap text-ink"
                  style={{ left: `calc(${centre} + ${shift}px)`, top: narrow ? `calc(${row} + 18px)` : row }}
                >
                  {space.name}
                  <Show when={!narrow && !low && ping(props.entries[space.id])}>
                    <span class="block text-xs text-muted">{ping(props.entries[space.id])}</span>
                  </Show>
                </p>
              </div>
            );
          }}
        </For>
        <For each={edges}>
          {(edge) => {
            const { turned, x, y } = outside(edge, size);
            return field(edge, 'length', units(x), units(y), edge.label, turned);
          }}
        </For>
      </div>
    </section>
  );
}
