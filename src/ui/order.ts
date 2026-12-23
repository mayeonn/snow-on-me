/**
 * 입력 요청의 순서. 여는 데 오래 걸린 입력이, 그 뒤에 요청해 먼저 보인 입력을 덮지 않게 한다.
 * 열지 못한 요청은 아무것도 보이지 않으므로, 앞서 기다리던 요청을 막지 않는다.
 */
export class RequestOrder {
  private requested = 0;
  private shown = 0;

  /** 새 요청의 순번 */
  next(): number {
    return ++this.requested;
  }

  /** 이 요청의 결과를 보여도 되는지. 된다면 지금 보이는 요청으로 기록한다. */
  claim(request: number): boolean {
    if (request < this.shown) return false;
    this.shown = request;
    return true;
  }
}
