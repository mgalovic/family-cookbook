import '@fontsource-variable/bodoni-moda/wght.css';
import '@fontsource-variable/instrument-sans/wght.css';
import './styles/tokens.css';
import './styles/app.css';
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Empty, TabBar, Timers } from './parts';
import { byId, load, recipes, route } from './store';
import { Find, GroupView, Home, Saved } from './views/browse';
import { ChangesView, EditView, NoRecipe } from './views/edit';
import { Healthy } from './views/healthy';
import { Kitchen } from './views/kitchen';
import { PlanView, Shopping } from './views/plan';
import { Settings } from './views/settings';
import { CookView, RecipeView } from './views/recipe';

function App() {
  const [failed, setFailed] = useState(false);
  const start = () => { setFailed(false); load().catch(() => setFailed(true)); };
  useEffect(start, []);
  const at = route.value, cooking = at.endsWith('-cook'), editing = at.endsWith('-edit'), r = byId.value.get(cooking || editing ? at.slice(0, -5) : at);
  useEffect(() => { document.title = r ? r.title : 'Family cookbook'; }, [r]);
  if (failed) return <Empty title="The recipes didn’t load"><p>Check your connection and try again.</p><button class="solid" onClick={start}>Try again</button></Empty>;
  if (!recipes.value.length) return <p class="wrap loading">Opening the cookbook…</p>;
  const page = r ? (editing ? <EditView key={r.id} r={r} /> : <RecipeView r={r} />)
    : at === 'all' ? <Find /> : at === 'saved' ? <Saved /> : at === 'settings' ? <Settings /> : at === 'kitchen' ? <Kitchen /> : at === 'plan' ? <PlanView /> : at === 'shopping' ? <Shopping /> : at === 'changes' ? <ChangesView /> : at === 'healthy' ? <Healthy /> : at.startsWith('group-') ? <GroupView id={at.slice(6)} />
    : at === 'home' ? <Home /> : <NoRecipe />;
  return <>{page}{r && cooking ? <CookView r={r} /> : <Timers />}<TabBar at={r ? '' : at} /></>;
}
render(<App />, document.getElementById('app')!);

// On the website the app also works offline. Previews inside another page are left alone.
if (import.meta.env.PROD && 'serviceWorker' in navigator && window.top === window) addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* works online without it */ }); });
void navigator.storage?.persist?.().catch(() => false);
