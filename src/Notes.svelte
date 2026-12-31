<!-- The narrator's window: what to say now, and what comes next. The audience sees the stage in the other one. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { TRAITS } from './lib/data.ts';
  import { notesLink } from './lib/notesLink.ts';
  import { shows } from './lib/playlists.ts';
  import { direction, paragraphs, type Place } from './lib/shows.ts';

  let place = $state.raw<Place | null>(null);
  let list = $derived(shows.find((s) => s.key === place?.key));
  let step = $derived(list?.steps[place!.index]);
  let next = $derived(list?.steps[place!.index + 1]);
  let nowBox = $state<HTMLElement>();

  // The clock survives a reload of this window.
  interface Clock { key: string; before: number; since: number | null }
  const saved = sessionStorage.getItem('clock');
  let clock = $state.raw<Clock>(saved ? JSON.parse(saved) : { key: '', before: 0, since: null });
  let now = $state(Date.now());
  let elapsed = $derived(Math.max(0, Math.floor((clock.before + (clock.since ? now - clock.since : 0)) / 1000)));
  let time = $derived(`${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, '0')}`);

  function setClock(before: number, since: number | null, key = clock.key) {
    now = Date.now();
    clock = { key, before, since };
    sessionStorage.setItem('clock', JSON.stringify(clock));
  }
  function toggle() {
    const t = Date.now();
    if (clock.since) setClock(clock.before + t - clock.since, null);
    else setClock(clock.before, t);
  }

  const link = notesLink(location.hash.split('/')[1] ?? '', (message) => {
    if (message.type !== 'showing') return;
    const to = message.place;
    if (to && to.key !== clock.key) setClock(0, null, to.key);
    // It starts by itself on the first step forward.
    else if (to && to.key === place?.key && to.index > place.index && !clock.since && !clock.before) setClock(0, Date.now());
    if (to?.key !== place?.key || to?.index !== place?.index) nowBox?.scrollTo(0, 0);
    place = to;
  });
  const press = (key: string) => link.send({ type: 'key', key });

  function onkeydown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!direction(e.key) && !/^[0-9s]$/i.test(e.key)) return;
    e.preventDefault();
    if (!e.repeat) press(e.key);
  }

  const colorOf = (text: string) => TRAITS.find((t) => t.name.toLowerCase() === text.toLowerCase())?.color;

  onMount(() => {
    link.send({ type: 'hello' });
    const timer = setInterval(() => (now = Date.now()), 250);
    return () => {
      clearInterval(timer);
      link.close();
    };
  });
</script>

{#snippet words(prose: string)}
  {#each paragraphs(prose) as spans, i (i)}
    <p>{#each spans as span, k (k)}{#if span.bold}<strong style:color={colorOf(span.text)}>{span.text}</strong>{:else if span.italic}<em>{span.text}</em>{:else}{span.text}{/if}{/each}</p>
  {/each}
{/snippet}

<svelte:head><title>Notes</title></svelte:head>
<!-- A button that keeps the focus would also take the next press of the space bar. -->
<svelte:window {onkeydown} onclick={() => (document.activeElement as HTMLElement | null)?.blur()} />

<main>
  {#if list && step && place}
    <header>
      <span>{step.part}</span>
      <span class="count">{place.index + 1} / {list.steps.length}</span>
      <span class="clock">
        <button onclick={() => setClock(0, null)}>Reset</button>
        <button onclick={toggle}>{clock.since ? 'Pause' : 'Start'}</button>
        <strong class={{ paused: !clock.since }}>{time}</strong>
      </span>
    </header>
    <section class="now" bind:this={nowBox}>
      <h1>{step.heading}</h1>
      {@render words(step.prose)}
    </section>
    <section class="next">
      {#if next}
        <h2>Next: {next.heading}{next.part === step.part ? '' : ` (${next.part})`}</h2>
        {@render words(next.prose)}
      {:else}
        <h2>That's the end</h2>
      {/if}
    </section>
    <footer>
      <button onclick={() => press('ArrowLeft')}>← Back</button>
      <button class="go" onclick={() => press('ArrowRight')}>Next →</button>
    </footer>
  {:else}
    <div class="waiting">
      <p>Pick what to play:</p>
      {#each shows as show, i (show.key)}
        <button onclick={() => press(String(i + 1))}>{show.title}</button>
      {/each}
      <small>If nothing happens, close this window and press N in the chart's window.</small>
    </div>
  {/if}
</main>

<style>
  main { box-sizing: border-box; height: 100%; display: flex; flex-direction: column; gap: 18px; padding: 20px 28px; }
  header { display: flex; align-items: center; gap: 20px; font-size: 24px; color: #a9a9b4; }
  .count, .clock { font-variant-numeric: tabular-nums; }
  .clock { margin-left: auto; display: flex; align-items: center; gap: 8px; }
  .clock strong { min-width: 2.4em; text-align: right; font-size: 44px; line-height: 1; color: #fff; }
  .clock .paused { color: #777786; }
  h1 { margin: 0 0 12px; font-size: 26px; font-weight: 600; color: #a9a9b4; }
  h2 { margin: 0 0 6px; font-size: 22px; font-weight: 600; }
  p { margin: 0 0 0.6em; font-weight: 500; }
  .now { flex: 1; min-height: 0; overflow: auto; font-size: clamp(28px, 4.4vw, 46px); line-height: 1.25; }
  .next {
    flex: none; max-height: 30%; overflow: auto; padding-top: 14px; border-top: 1px solid #33333f;
    font-size: 24px; line-height: 1.3; color: #a9a9b4;
  }
  footer { display: flex; gap: 12px; }
  footer button { flex: 1; padding: 12px; font-size: 26px; }
  footer .go { flex: 3; }
  button { padding: 4px 12px; border: 1px solid #55555f; border-radius: 8px; background: none; color: #fff; font: inherit; font-size: 20px; font-weight: 600; cursor: pointer; }
  button:hover { background: #262632; }
  .waiting { margin: auto; display: flex; flex-direction: column; gap: 12px; font-size: 28px; text-align: center; }
  .waiting button { font-size: 28px; padding: 10px 24px; }
  small { font-size: 18px; color: #a9a9b4; }
</style>
