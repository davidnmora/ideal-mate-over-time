import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';
import chastity from './assets/chastity.jpg';
import goodLooks from './assets/good-looks.jpg';
import Notes from './Notes.svelte';

// Fetch every weight and picture now, so the show can go on without a connection.
for (const weight of [500, 600, 700]) document.fonts.load(`${weight} 1em 'Barlow Condensed'`);
for (const src of [chastity, goodLooks]) new Image().src = src;

export default mount(location.hash.startsWith('#notes') ? Notes : App, { target: document.getElementById('app')! });
