<script lang="ts" module>
  export type ClearSide = 'right' | 'left' | 'none';
</script>

<script lang="ts">
  import { cubicInOut } from 'svelte/easing';
  import { Tween } from 'svelte/motion';
  import { fade } from 'svelte/transition';
  import chastityPicture from '../assets/chastity.jpg';
  import goodLooksPicture from '../assets/good-looks.jpg';
  import { FIRST_YEAR, LAST_YEAR, rankAt, TRAIT_COUNT, TRAITS, YEARS } from './data.ts';
  import type { Show } from './show.svelte.ts';

  let { show, clear }: { show: Show; clear: ClearSide } = $props();

  const W = 1920;
  const H = 1080;
  const TOP = 172;
  const BOTTOM = 972;
  const ROW = (BOTTOM - TOP) / (TRAIT_COUNT - 1);
  const TIP_PICTURE = 34;
  const DECADES = [1940, 1950, 1960, 1970, 1980, 1990, 2000];
  const PICTURES: Record<string, { src: string; side: number }> = {
    Chastity: { src: chastityPicture, side: 0 },
    'Good Looks': { src: goodLooksPicture, side: 1 },
  };

  const WOMEN = { symbol: '♀\uFE0E', name: 'Women', color: '#ff9ecb' };
  const MEN = { symbol: '♂\uFE0E', name: 'Men', color: '#7cc4ff' };

  // The part of the frame the chart may use; the rest is kept clear for the narrator.
  const AREAS = { right: [0, 1440], left: [480, 1920], none: [0, 1920] };
  const area = Tween.of(() => AREAS[clear], { duration: 600, easing: cubicInOut });

  const mix = (a: number, b: number, t: number) => a + (b - a) * t;

  let view = $derived(show.view);
  let left = $derived(area.current[0] + 104);
  // Leaves room for the longest label beside a tip at 2008.
  let right = $derived(area.current[1] - 436);
  let x = $derived((year: number) => mix(left, right, (year - FIRST_YEAR) / (LAST_YEAR - FIRST_YEAR)));
  const y = (rank: number) => TOP + (rank - 1) * ROW;

  let chartShown = $derived(1 - view.picsBig);
  let middle = $derived((area.current[0] + area.current[1]) / 2);

  let guessPath = $derived.by(() => {
    const guess = show.guess;
    if (!guess) return null;
    const { points } = guess;
    const end = mix(points[0].year, points.at(-1)!.year, view.guessDrawn);
    const drawn = points.filter((p) => p.year < end);
    const i = Math.max(1, drawn.length);
    const [a, b] = [points[i - 1], points[i]];
    if (a && b) drawn.push({ year: end, rank: mix(a.rank, b.rank, (end - a.year) / (b.year - a.year)) });
    return {
      trait: guess.trait,
      color: TRAITS.find((t) => t.name === guess.trait)!.color,
      end,
      tip: drawn.at(-1)!,
      d: drawn.map((p) => `${x(p.year)},${y(p.rank)}`).join(' '),
    };
  });

  let lines = $derived(
    TRAITS.map((trait, i) => {
      const ranks = trait.women.map((w, k) => mix(w, trait.men[k], view.men));
      const dots = YEARS.flatMap((year, k) => (year <= view.year + 1e-6 ? [{ year, x: x(year), y: y(ranks[k]) }] : []));
      const rank = rankAt(ranks, view.year);
      const tip = { x: x(view.year), y: y(rank) };
      const focus = view.focus[i];

      // The other gender's line splits off from this one, and rejoins it on the way out.
      const split = view.compare[i];
      const others = trait.men.map((m, k) => mix(ranks[k], mix(m, trait.women[k], view.men), split));
      const otherRank = rankAt(others, view.year);
      const otherDots = dots.map((d, k) => ({ ...d, y: y(others[k]) }));
      const other = {
        split, dots: otherDots, tip: { x: tip.x, y: y(otherRank) }, rank: Math.round(otherRank),
        labelY: y(otherRank + view.otherNudge[i]),
      };

      const picture = PICTURES[trait.name];
      const pic = picture && {
        src: picture.src,
        x: mix(tip.x, middle + (picture.side ? 1 : -1) * 345, view.picsBig),
        y: mix(tip.y, 480, view.picsBig),
        r: mix(TIP_PICTURE, 290, view.picsBig),
        // At the tips a picture belongs to a line in play; on the opening card it always shows.
        opacity: view.picsShown * Math.max(focus * view.lines, view.picsBig),
      };

      // Step over a guess line that runs out from under this label.
      const ahead = guessPath?.trait === trait.name && guessPath.end > view.year + 1;
      return {
        trait, focus, dots, tip, pic, other, rank: Math.round(rank),
        path: [...dots, tip].map((p) => `${p.x},${p.y}`).join(' '),
        otherPath: [...otherDots, other.tip].map((p) => `${p.x},${p.y}`).join(' '),
        gap: [...dots, tip, other.tip, ...[...otherDots].reverse()].map((p) => `${p.x},${p.y}`).join(' '),
        labelX: tip.x + mix(22, TIP_PICTURE + 14, pic ? view.picsShown : 0),
        labelY: y(rank + view.nudge[i]) - (ahead ? ROW * 0.72 * view.guessShown : 0),
      };
    }).sort((a, b) => a.focus - b.focus),
  );

  let headline = $derived(show.step.takeaway || show.step.title);
  let headlineX = $derived(left + 500);
  let headlineSize = $derived(Math.min(58, (area.current[1] - 40 - headlineX) / (headline.length * 0.43)));
  let [who, otherWho] = $derived(view.men > 0.5 ? [MEN, WOMEN] : [WOMEN, MEN]);
  let arriving = $derived(show.step.who === 'men' ? MEN : WOMEN);
  let spot = $derived({
    from: x(view.spotFrom),
    to: x(view.spotTo),
    // Shades the lines up to their tips, but not the labels beyond.
    end: Math.max(x(view.spotTo), x(view.year) + 14),
  });
  // While comparing, the two genders share the corner.
  let comparing = $derived(Math.max(...view.compare));
</script>

<svg viewBox="0 0 {W} {H}" role="img" aria-label={headline || show.step.heading}>
  <defs>
    <clipPath id="circle" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5" /></clipPath>
  </defs>

  <g opacity={chartShown}>
    <!-- grid -->
    {#each DECADES as decade (decade)}
      <line class="decade-line" x1={x(decade)} x2={x(decade)} y1={TOP - 24} y2={BOTTOM + 24} />
      <text class="decade" x={x(Math.min(decade + 5, 2004.5))} y={BOTTOM + 78}>{decade}<tspan class="s">s</tspan></text>
    {/each}
    {#each TRAITS as _, i (i)}
      <text class="rank" x={left - 44} y={y(i + 1)}>{i + 1}</text>
    {/each}

    <!-- header -->
    <text class="who" x={left - 60} y={mix(98, 66, comparing)} font-size={mix(84, 60, comparing)} fill={who.color}>
      {who.symbol} {who.name}
    </text>
    <text class="who" x={left - 60} y="126" font-size="60" fill={otherWho.color} opacity={comparing * 0.8}>
      {otherWho.symbol} {otherWho.name}
    </text>
    <text class="year" x={left + 456} y="98">{Math.round(view.year)}</text>
    {#key headline}
      <text
        class={['headline', show.step.takeaway && 'takeaway']} x={headlineX} y="96" font-size={headlineSize}
        in:fade={{ duration: 350, delay: 200 }} out:fade={{ duration: 200 }}>{headline}</text>
    {/key}

    <!-- guess -->
    {#if guessPath}
      <g opacity={view.guessShown}>
        <polyline class="guess" points={guessPath.d} stroke={guessPath.color} />
        <text class="guess-label" x={x(guessPath.tip.year) + 16} y={y(guessPath.tip.rank)} fill={guessPath.color}
          opacity={Math.max(0, view.guessDrawn * 5 - 4)}>what you might expect</text>
      </g>
    {/if}

    <!-- the other gender -->
    {#each lines as { other, trait, gap, otherPath, labelX, focus: f } (trait.name)}
      {#if other.split > 0}
        <g opacity={view.lines * f}>
          <polygon points={gap} fill={trait.color} opacity={0.16 * other.split} />
          <g opacity={0.6 * Math.min(1, other.split * 3)}>
            <polyline class="line" points={otherPath} stroke-width="8" stroke={trait.color} />
            {#each other.dots as dot (dot.year)}<circle cx={dot.x} cy={dot.y} r="8" fill={trait.color} />{/each}
          </g>
          <text class="label" x={labelX} y={other.labelY} fill={otherWho.color} opacity={other.split}>
            {otherWho.symbol}<tspan class="label-rank" dx="10">#{other.rank}</tspan>
          </text>
        </g>
      {/if}
    {/each}

    <!-- lines -->
    {#each lines as { focus: f, ...line } (line.trait.name)}
      <g opacity={view.lines}>
        <g opacity={mix(0.2, 1, f)}>
          <polyline class="line" points={line.path} stroke-width={mix(4, 13, f)} stroke="#a9a9b4" opacity={1 - f} />
          <polyline class="line" points={line.path} stroke-width={mix(4, 13, f)} stroke={line.trait.color} opacity={f} />
          {#each line.dots as dot (dot.year)}
            <circle cx={dot.x} cy={dot.y} r={mix(5, 12, f)} fill={f > 0.5 ? line.trait.color : '#a9a9b4'} />
            <circle cx={dot.x} cy={dot.y} r={5 * f} fill="#0b0b10" />
          {/each}
        </g>
        {#if f > 0}
          <text class="label" x={line.labelX} y={line.labelY} fill={line.trait.color} opacity={f}>
            {#if line.other.split > 0}<tspan fill={who.color} opacity={line.other.split}>{who.symbol}{' '}</tspan>{/if}{line.trait.name}<tspan class="label-rank" dx="12">#{line.rank}</tspan>
          </text>
        {/if}
      </g>
    {/each}

    <!-- spotlight -->
    {#if view.spotShown > 0}
      <g opacity={view.spotShown}>
        <rect class="shade" x={left - 14} y={TOP - 26} width={spot.from - left + 14} height={BOTTOM - TOP + 52} />
        <rect class="shade" x={spot.to} y={TOP - 26} width={spot.end - spot.to} height={BOTTOM - TOP + 52} />
        <rect class="spot" x={spot.from} y={TOP - 26} width={spot.to - spot.from} height={BOTTOM - TOP + 52} />
        <text class="spot-year" x={spot.from} y={TOP - 36}>{Math.round(view.spotFrom)}</text>
        <text class="spot-year" x={spot.to} y={TOP - 36}>{Math.round(view.spotTo)}</text>
      </g>
    {/if}
  </g>

  <!-- opening card -->
  <g opacity={view.picsBig * view.picsShown} class="card">
    <text x={middle} y="480" class="vs">vs</text>
  </g>

  {#each lines as { pic, trait } (trait.name)}
    {#if pic}
      <g opacity={pic.opacity}>
        <image href={pic.src} x={pic.x - pic.r} y={pic.y - pic.r} width={pic.r * 2} height={pic.r * 2} clip-path="url(#circle)" />
        <circle cx={pic.x} cy={pic.y} r={pic.r} fill="none" stroke={trait.color} stroke-width={mix(5, 12, view.picsBig)} />
        <text class="card-name" x={pic.x} y={pic.y + 420} fill={trait.color} opacity={Math.max(0, view.picsBig * 2 - 1)}>{trait.name}</text>
      </g>
    {/if}
  {/each}
</svg>

{#if view.flash > 0}
  <div class="flash" style:opacity={view.flash} style:color={arriving.color}>
    <span class="flash-symbol">{arriving.symbol}</span>
    <span class="flash-name">{arriving.name}</span>
  </div>
{/if}

<style>
  svg { display: block; width: min(100vw, calc(100vh * 16 / 9)); height: auto; }
  text { font-weight: 600; }
  .decade-line { stroke: #2b2b36; stroke-width: 2; }
  .decade { fill: #d5d5de; font-size: 56px; text-anchor: middle; }
  .s { font-size: 34px; }
  .rank { fill: #777786; font-size: 32px; text-anchor: end; dominant-baseline: central; }
  .who { font-weight: 700; }
  .year { font-size: 84px; font-weight: 700; fill: #fff; text-anchor: end; font-variant-numeric: tabular-nums; }
  .headline { fill: #d5d5de; }
  .takeaway { fill: #fff; font-weight: 700; }
  .line { fill: none; stroke-linejoin: round; stroke-linecap: round; }
  .guess { fill: none; stroke-width: 6; stroke-linecap: round; stroke-dasharray: 0.1 15; }
  .guess-label { font-size: 38px; font-weight: 500; font-style: italic; dominant-baseline: central; }
  .label {
    font-size: 48px; dominant-baseline: central;
    paint-order: stroke; stroke: #0b0b10; stroke-width: 10px; stroke-linejoin: round;
  }
  .label-rank { fill: #fff; font-weight: 700; }
  .shade { fill: #0b0b10; opacity: 0.8; }
  .spot { fill: none; stroke: #fff; stroke-width: 3; opacity: 0.7; }
  .spot-year { fill: #fff; font-size: 38px; font-weight: 700; text-anchor: middle; }
  .flash {
    position: fixed; inset: 0; background: #0b0b10; pointer-events: none;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    font-weight: 700; line-height: 1;
  }
  .flash-symbol { font-size: 60vh; line-height: 0.95; }
  .flash-name { font-size: 18vh; }
  .vs { fill: #fff; font-size: 80px; font-style: italic; text-anchor: middle; dominant-baseline: central; }
  .card-name { font-size: 120px; font-weight: 700; text-anchor: middle; }
</style>
