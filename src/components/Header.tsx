export function Header(props: { renderer: string }) {
  return (
    <header class="panel fixed top-[18px] left-[18px] flex items-center gap-3 px-[17px] py-3 max-wide:top-2 max-wide:left-2 max-wide:p-2.5">
      <h1 class="text-[17px] font-bold tracking-[1px] max-wide:text-[14px]">住宅模型</h1>
      <p class="text-xs tracking-[1px] text-muted max-wide:hidden">V27{props.renderer && ` ／ ${props.renderer}`}</p>
    </header>
  );
}
