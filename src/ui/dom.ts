/** id 로 요소를 찾는다. 없거나 종류가 다르면 화면을 만들 수 없으므로 던진다. */
export function find<T extends HTMLElement>(root: Document, id: string, type: new () => T): T {
  const element = root.getElementById(id);
  if (!(element instanceof type)) throw new Error(`#${id} 요소가 없습니다.`);
  return element;
}
