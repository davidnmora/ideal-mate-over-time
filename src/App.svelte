<script lang="ts">
  import { onMount } from 'svelte';
  import { notesLink, openNotes, stageId } from './lib/notesLink.ts';
  import { shows } from './lib/playlists.ts';
  import { Show } from './lib/show.svelte.ts';
  import { direction, readPlace } from './lib/shows.ts';
  import Stage, { type ClearSide } from './lib/Stage.svelte';
  import Start from './Start.svelte';

  // The address remembers the place (#video/step), so saving a script file or reloading keeps it.
  function playingAt(hash: string) {
    const place = readPlace(hash, shows);
    if (!place) return null;
    const list = shows.find((s) => s.key === place.key)!;
    return { list, show: new Show(list.steps, place.index) };
  }
  let playing = $state.raw(playingAt(location.hash));

  const id = stageId();
  const link = notesLink(id, (message) => {
    if (message.type === 'hello') tellNotes();
    else if (message.type === 'key') press(message.key);
  });
  const tellNotes = () =>
    link.send({ type: 'showing', place: playing && { key: playing.list.key, index: playing.show.index } });

  const SIDES: ClearSide[] = ['right', 'left', 'none'];
  let clear = $state<ClearSide>(SIDES.find((s) => s === localStorage.getItem('clear')) ?? 'right');
  let idle = $state(false);
  let idleTimer: ReturnType<typeof setTimeout>;

  function move(by: 1 | -1) {
    if (!playing) return;
    playing.show.move(by);
    history.replaceState(null, '', `#${playing.list.key}/${playing.show.index + 1}`);
    tellNotes();
  }

  /** Does what a key says, from this window or the notes. False if the key means nothing here. */
  function press(key: string): boolean {
    const by = direction(key);
    if (by) {
      if (!playing) return false;
      move(by);
    } else if (key === '0') location.hash = '';
    else if (shows[Number(key) - 1]) location.hash = `${shows[Number(key) - 1].key}/1`;
    else if (key.toLowerCase() === 's') {
      clear = SIDES[(SIDES.indexOf(clear) + 1) % SIDES.length];
      localStorage.setItem('clear', clear);
    } else return false;
    return true;
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (e.repeat) {
      if (playing && direction(e.key)) e.preventDefault();
    } else if (key === 'n') openNotes(id);
    else if (key === 'f') {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    } else if (press(e.key)) e.preventDefault();
  }

  function onhashchange() {
    playing = playingAt(location.hash);
    tellNotes();
  }

  function onpointermove() {
    idle = false;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => (idle = true), 1500);
  }

  // Keep the screen from sleeping while talking over a still chart. The browser drops the lock when the page is hidden.
  let visible = $state(document.visibilityState === 'visible');
  let onStage = $derived(playing !== null);
  $effect(() => {
    if (!onStage || !visible || !navigator.wakeLock) return;
    const lock = navigator.wakeLock.request('screen').catch(() => null);
    return () => void lock.then((l) => l?.release());
  });

  onMount(() => {
    tellNotes();
    return () => link.close();
  });
</script>

<svelte:head><title>{playing && playing.list.key !== 'full' ? playing.list.title : 'The ideal mate over time'}</title></svelte:head>
<svelte:window {onkeydown} {onpointermove} {onhashchange} />
<svelte:document onvisibilitychange={() => (visible = document.visibilityState === 'visible')} />

{#if playing}
  {#key playing}
    <!-- Keys do the same as a click, on the window above. -->
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class={['page', { idle }]} onclick={() => move(1)}>
      <Stage show={playing.show} {clear} />
    </div>
  {/key}
{:else}
  <Start {shows} onnotes={() => openNotes(id)} />
{/if}

<style>
  .page { height: 100%; display: grid; place-items: center; cursor: pointer; }
  .idle { cursor: none; }
</style>
