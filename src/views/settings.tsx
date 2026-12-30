import { changeCount, mode, view } from '../store';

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
      <section aria-labelledby="set-changes"><h2 id="set-changes">Your changes</h2><p class="small">Edited recipes, comments and wishes, ready to send.</p><a class="line" href="#changes">{changeCount.value ? `See ${changeCount.value} ${changeCount.value === 1 ? 'change' : 'changes'}` : 'Open'}</a></section>
      <p class="small">These settings are kept on this device.</p>
    </div></div>
  </main>
);
