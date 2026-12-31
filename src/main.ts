import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';

// Fetch every weight now, so the show can go on without a connection.
for (const weight of [500, 600, 700]) document.fonts.load(`${weight} 1em 'Barlow Condensed'`);

export default mount(App, { target: document.getElementById('app')! });
