import { createEffect, createSignal, createStore, For } from 'solid-js';
import { ToolButton } from '../components/ToolButton';
import { Floor } from './Floor';
import { load, PLANS, report, save, type Entry } from './spaces';

/** Page for writing the measured sides of each space on the floor plan. */
export function Dimensions() {
  const [entries, setEntries] = createStore(load());
  const [message, setMessage] = createSignal('');

  createEffect(
    () => JSON.stringify(entries),
    (text) => {
      if (!save(text)) setMessage('瀏覽器不允許儲存，關閉前請先複製');
    },
  );

  function write(id: string, key: keyof Entry, value: string) {
    setEntries((draft) => {
      draft[id] ??= { width: '', length: '' };
      draft[id][key] = value;
    });
  }
  /** Enter goes to the next field. */
  function advance(e: KeyboardEvent & { currentTarget: HTMLElement }) {
    if (e.key !== 'Enter' || !(e.target instanceof HTMLInputElement)) return;
    const fields = [...e.currentTarget.querySelectorAll('input')];
    fields[fields.indexOf(e.target) + 1]?.focus();
  }
  async function copy() {
    const text = report(entries);
    try {
      await navigator.clipboard.writeText(text);
      setMessage('已複製');
    } catch {
      // No clipboard outside https and localhost.
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
      link.download = 'dimensions.txt';
      link.click();
      setMessage('已下載文字檔');
    }
    setTimeout(() => setMessage(''), 3000);
  }

  return (
    <main class="h-dvh overflow-auto bg-[#f7f6ef] [--unit:clamp(0.76px,(100dvh-150px)/1020,1.4px)] max-wide:[--unit:calc((100vw-76px)/502)]" onKeyDown={advance}>
      <header class="sticky top-0 left-0 z-20 flex h-12 items-center gap-3 bg-[#f7f6ef]/95 px-4">
        <a href="../" class="text-muted hover:text-ink" aria-label="回 3D 模型">←</a>
        <p>點框填公分</p>
        <p role="status" class="ml-auto text-accent">{message()}</p>
        <ToolButton class="min-h-9 bg-accent px-4 text-white hover:bg-ink" onClick={copy}>複製</ToolButton>
      </header>
      <div class="flex w-full min-w-fit justify-center gap-[clamp(90px,10vw,170px)] px-9 pb-10 max-wide:flex-col max-wide:items-center max-wide:gap-12">
        <For each={PLANS}>{(plan) => <Floor plan={plan} entries={entries} onWrite={write} />}</For>
      </div>
    </main>
  );
}
