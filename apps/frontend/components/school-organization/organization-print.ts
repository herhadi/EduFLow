export function buildOrganizationPrintMarkup(
  source: HTMLElement,
  canvasHeight: number
): string {
  const clone = source.cloneNode(true) as HTMLElement;
  clone
    .querySelectorAll('input,select,button')
    .forEach((node) => node.remove());
  clone
    .querySelectorAll('.org-print-node > div.border-t')
    .forEach((node) => node.remove());
  clone.querySelectorAll('.org-print-node').forEach((node) => {
    const card = node as HTMLElement;
    card.style.transform = 'none';
    card.style.boxShadow = 'none';
    card.style.transition = 'none';
    card.style.backgroundColor = '#fff';
    card.style.color = '#111';
    card.style.borderColor = '#64748b';
    card.querySelectorAll('img').forEach((img) => {
      (img as HTMLImageElement).style.objectFit = 'cover';
    });
  });
  clone.style.cssText = `position:relative;width:1900px;height:${canvasHeight}px;transform:none;overflow:visible;`;
  const inner = clone.firstElementChild as HTMLElement | null;
  if (inner)
    inner.style.cssText = `position:relative;width:1900px;height:${canvasHeight}px;transform:none;inset:auto;overflow:visible;`;
  const transformLayer = clone.firstElementChild as HTMLElement | null;
  if (transformLayer) {
    transformLayer.style.transform = 'none';
    transformLayer.style.position = 'relative';
    transformLayer.style.left = '0';
    transformLayer.style.top = '0';
  }
  const grid = clone.querySelector(
    '[style*="radial-gradient"]'
  ) as HTMLElement | null;
  if (grid) grid.style.display = 'none';
  return clone.innerHTML;
}
