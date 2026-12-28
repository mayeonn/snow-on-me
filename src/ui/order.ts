/**
 * 입력 요청의 순서. 여는 데 오래 걸린 입력이, 그 뒤에 요청해 먼저 보인 입력을 덮지 않게 한다.
 * 열지 못한 요청은 아무것도 보이지 않으므로, 앞서 기다리던 요청을 막지 않는다.
 */
export class RequestOrder {
  private requested = 0;
  private shown = 0;
  private camera = 0;

  /** 새 요청의 순번 */
  next(): number {
    return ++this.requested;
  }

  /**
   * 새 카메라 요청의 순번. 카메라를 다시 요청하면 앞선 카메라 요청은 대체되어,
   * 열리면 정리하고 실패해도 알리지 않는다. 열기가 매달려도 다시 누르면 새로 연다.
   */
  nextCamera(): number {
    this.camera = this.next();
    return this.camera;
  }

  /** 기다리던 카메라 요청을 버린다. 열리면 정리하고, 실패는 알리지 않는다(떠난 사이의 권한 거부만 Inputs 가 알린다). */
  dropCamera(): void {
    this.camera = 0;
  }

  /** 뒤에 다른 카메라 요청이 있어 이 카메라 요청의 결과를 쓰지 않는지 */
  replaced(request: number): boolean {
    return request !== this.camera;
  }

  /** 이 요청 뒤에 요청한 입력이 이미 보이는지. 그렇다면 이 요청의 결과는 더 알릴 필요가 없다. */
  stale(request: number): boolean {
    return request < this.shown;
  }

  /** 이 요청의 결과를 보여도 되는지. 된다면 지금 보이는 요청으로 기록한다. */
  claim(request: number): boolean {
    if (this.stale(request)) return false;
    this.shown = request;
    return true;
  }
}
