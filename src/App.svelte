<script lang="ts">
  import type { Video } from './lib/script.ts';
  import { Show } from './lib/show.svelte.ts';
  import Stage, { type ClearSide } from './lib/Stage.svelte';

  const files = import.meta.glob<Video>('../script/*.md', { eager: true, import: 'default' });
  const videos = Object.keys(files).sort().map((k) => files[k]);

  // The address remembers the place (#video/step), so saving a script file or reloading keeps it.
  const [videoNo, stepNo] = location.hash.slice(1).split('/').map(Number);
  const videoIndex = videos[videoNo - 1] ? videoNo - 1 : 0;
  const video = videos[videoIndex];
  const show = new Show(video.steps, (stepNo || 1) - 1);

  const SIDES: ClearSide[] = ['right', 'left', 'none'];
  let clear = $state<ClearSide>(SIDES.find((s) => s === localStorage.getItem('clear')) ?? 'right');
  let idle = $state(false);
  let idleTimer: ReturnType<typeof setTimeout>;

  function move(by: 1 | -1) {
    show.move(by);
    history.replaceState(null, '', `#${videoIndex + 1}/${show.index + 1}`);
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) {
      e.preventDefault();
      if (!e.repeat) move(1);
    } else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) {
      e.preventDefault();
      if (!e.repeat) move(-1);
    } else if (videos[Number(e.key) - 1]) {
      location.hash = `${e.key}/1`;
    } else if (e.key.toLowerCase() === 's') {
      clear = SIDES[(SIDES.indexOf(clear) + 1) % SIDES.length];
      localStorage.setItem('clear', clear);
    } else if (e.key.toLowerCase() === 'f') {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    }
  }

  function onpointermove() {
    idle = false;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => (idle = true), 1500);
  }
</script>

<svelte:head><title>{video.title}</title></svelte:head>
<svelte:window {onkeydown} {onpointermove} onhashchange={() => location.reload()} />

<!-- Keys do the same as a click, on the window above. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class={['page', { idle }]} onclick={() => move(1)}>
  <Stage {show} {clear} />
</div>

<style>
  .page { height: 100%; display: grid; place-items: center; cursor: pointer; }
  .idle { cursor: none; }
</style>
