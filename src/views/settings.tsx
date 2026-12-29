import { mode, view } from '../store';

export const Settings = () => (
  <main>
    <header class="wrap top"><h1>Settings</h1></header>
    <div class="wrap"><div class="settings">
      <section aria-labelledby="set-mode"><h2 id="set-mode">Appearance</h2>
        <div class="choice">
          <button aria-pressed={mode.value === 'light'} onClick={() => { mode.value = 'light'; }}>Light</button>
          <button aria-pressed={mode.value === 'dark'} onClick={() => { mode.value = 'dark'; }}>Dark</button>
        </div></section>
      <section aria-labelledby="set-view"><h2 id="set-view">Open recipes as</h2>
        <div class="choice">
          <button aria-pressed={view.value === 'full'} onClick={() => { view.value = 'full'; }}>Full recipe</button>
          <button aria-pressed={view.value === 'tabs'} onClick={() => { view.value = 'tabs'; }}>Two tabs</button>
        </div></section>
      <p class="small">These settings are kept on this device.</p>
    </div></div>
  </main>
);
