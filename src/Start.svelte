<script lang="ts">
  import type { PlayList } from './lib/shows.ts';

  let { shows, onnotes }: { shows: PlayList[]; onnotes: () => void } = $props();

  const KEYS = [
    ['→', 'next step, or click'], ['←', 'back'], ['N', 'notes window'], ['F', 'full screen'],
    ['S', 'which side stays clear'], ['0', 'this page'],
  ];
  // The colours stand for who the video is about.
  const women = { symbol: '♀\uFE0E', color: '#ff9ecb' };
  const men = { symbol: '♂\uFE0E', color: '#7cc4ff' };
  const signs = (steps: PlayList['steps']) => {
    const both = steps.some((s) => s.compare.length > 0 && s.who === 'women');
    return both ? [women, men] : [steps[0].who === 'men' ? men : women];
  };
</script>

<main>
  <h1>The ideal mate over time</h1>
  <p class="intro">How American women and men ranked 18 traits in a romantic partner, from 1939 to 2008.</p>

  <nav>
    {#each shows as show, i (show.key)}
      <a href="#{show.key}/1" class={{ full: show.key === 'full' }}>
        <span class="signs" aria-hidden="true">
          {#each signs(show.steps) as sign (sign.symbol)}<span style:color={sign.color}>{sign.symbol}</span>{/each}
        </span>
        <span class="title">{show.title}</span>
        <span class="about">
          <kbd>{i + 1}</kbd>
          {show.key === 'full' ? 'All of it in one go, about' : 'About'} {show.minutes} min
        </span>
      </a>
    {/each}
  </nav>

  <footer>
    <button onclick={onnotes}>Open the notes window</button>
    <ul>
      {#each KEYS as [key, what] (key)}<li><kbd>{key}</kbd> {what}</li>{/each}
    </ul>
  </footer>
</main>

<style>
  main {
    box-sizing: border-box; height: 100%; overflow: auto; max-width: 1200px; margin: 0 auto; padding: 32px;
    display: flex; flex-direction: column; gap: 32px;
  }
  main::before, main::after { content: ''; margin: auto; }
  h1 { margin: 0; font-size: clamp(44px, 7vw, 92px); line-height: 1; }
  .intro { margin: -12px 0 0; font-size: clamp(22px, 2.4vw, 30px); font-weight: 500; color: #d5d5de; }
  nav { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr)); gap: 16px; }
  a {
    display: flex; flex-direction: column; gap: 10px; padding: 22px 24px; border-radius: 14px;
    background: #181820; color: #fff; text-decoration: none; transition: background 0.15s;
  }
  a:hover { background: #262632; }
  .full { grid-column: 1 / -1; }
  .signs { font-size: 64px; font-weight: 700; line-height: 1; }
  .title { font-size: 34px; font-weight: 700; line-height: 1.1; }
  .about { margin-top: auto; font-size: 22px; font-weight: 500; color: #a9a9b4; }
  kbd {
    display: inline-block; min-width: 1.1em; padding: 0 5px; margin-right: 4px; border: 1px solid #55555f; border-radius: 5px;
    font: inherit; text-align: center; color: #d5d5de;
  }
  footer { display: flex; flex-wrap: wrap; align-items: center; gap: 16px 28px; font-size: 20px; font-weight: 500; color: #a9a9b4; }
  ul { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 0; padding: 0; list-style: none; }
  button { padding: 8px 18px; border: 1px solid #55555f; border-radius: 8px; background: none; color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
  button:hover { background: #262632; }
</style>
