import { ComponentFactory } from "./ComponentFactory";
import { BaseView } from "./BaseView";

export class ViewManager {
  private readonly views = new Map<string, BaseView>();
  private readonly factory: ComponentFactory;

  constructor(factory: ComponentFactory) {
    this.factory = factory;
  }

  /**
   * Registra uma View no manager.
   */
  public register(view: BaseView): void {
    this.views.set(view.name, view);
  }

  /**
   * Resolve uma View pelo nome.
   * Lança erro se não estiver registrada — falha rápida intencional.
   */
  public resolve(name: string): BaseView {
    const view = this.views.get(name);

    if (!view) {
      throw new Error(
        `[ViewManager] View "${name}" não registrada. Registre-a em bootstrap antes de usar.`,
      );
    }

    return view;
  }

  public has(name: string): boolean {
    return this.views.has(name);
  }

  /** Retorna os nomes de todas as views registradas (útil para debug). */
  public list(): string[] {
    return Array.from(this.views.keys());
  }
}
