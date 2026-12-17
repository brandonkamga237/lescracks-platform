/**
 * The editor's plugins are built once, while what they call changes with every render.
 * This object is what they hold; the component plugs its current functions into it.
 */
export class EditorBridge {
  private keys: (event: KeyboardEvent) => boolean = () => false;
  private images: () => void = () => {};

  onKey = (event: KeyboardEvent) => this.keys(event);
  pickImage = () => this.images();

  handleKeys(handler: (event: KeyboardEvent) => boolean) {
    this.keys = handler;
  }

  handleImages(handler: () => void) {
    this.images = handler;
  }
}
