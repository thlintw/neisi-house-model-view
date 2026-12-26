export function Hint() {
  return (
    <p class="max-w-[96vw] rounded-[15px] bg-hint px-3.5 py-[7px] text-center text-xs text-white shadow-panel">
      <span class="pointer-coarse:hidden">{'左鍵旋轉　右鍵平移　滾輪縮放　雙擊聚焦'}</span>
      <span class="hidden pointer-coarse:inline">{'單指旋轉　雙指平移與縮放'}</span>
    </p>
  );
}
