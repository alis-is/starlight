import { mount } from 'svelte';
import '@alis-is/starlight/core.sass';
import Consumer from './Consumer.svelte';

mount(Consumer, { target: document.body, props: { legacy: window.name === 'legacy' } });
