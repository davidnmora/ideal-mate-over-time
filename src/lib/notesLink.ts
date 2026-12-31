import type { Place } from './shows.ts';

/** Keeps the stage and its notes window in step, between windows of one browser. */
export type NotesMessage =
  | { type: 'showing'; place: Place | null }
  | { type: 'hello' }
  | { type: 'key'; key: string };

// Each stage has its own notes, so two open tabs don't drive each other. Survives a reload.
export function stageId(): string {
  let id = sessionStorage.getItem('stage');
  if (!id) sessionStorage.setItem('stage', (id = Math.random().toString(36).slice(2, 8)));
  return id;
}

export function notesLink(id: string, onMessage: (message: NotesMessage) => void) {
  const channel = new BroadcastChannel(`ideal-mate-notes:${id}`);
  channel.onmessage = (event) => onMessage(event.data);
  return {
    send: (message: NotesMessage) => channel.postMessage(message),
    close: () => channel.close(),
  };
}

export const openNotes = (id: string) => window.open(`#notes/${id}`, `notes-${id}`, 'width=900,height=760');
