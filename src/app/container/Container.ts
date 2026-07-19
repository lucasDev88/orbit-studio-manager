type Constructor<T> = new (...args: any[]) => T;
type Factory<T> = () => T;

export class Container {
  private static readonly instances = new Map<any, any>();
  private static readonly factories = new Map<any, Factory<any>>();

  /**
   * Resolve uma instância do container.
   * Ordem: instância já existente → factory registrada → new direto
   */
  public static resolve<T>(target: Constructor<T>): T {
    if (this.instances.has(target)) {
      return this.instances.get(target) as T;
    }

    if (this.factories.has(target)) {
      const instance = this.factories.get(target)!() as T;
      this.instances.set(target, instance);
      return instance;
    }

    const instance = new target();
    this.instances.set(target, instance);
    return instance;
  }

  /**
   * Registra uma instância já construída.
   */
  public static register<T>(target: Constructor<T>, instance: T): void {
    this.instances.set(target, instance);
  }

  /**
   * Registra uma factory para instanciação lazy com dependências.
   * Exemplo: Container.registerFactory(Router, () => new Router(Container.resolve(ViewManager)));
   */
  public static registerFactory<T>(
    target: Constructor<T>,
    factory: Factory<T>,
  ): void {
    this.factories.set(target, factory);
  }

  public static remove<T>(target: Constructor<T>): void {
    this.instances.delete(target);
    this.factories.delete(target);
  }

  /** Usar apenas em testes. */
  public static clear(): void {
    this.instances.clear();
    this.factories.clear();
  }

  public static has<T>(target: Constructor<T>): boolean {
    return this.instances.has(target) || this.factories.has(target);
  }
}
