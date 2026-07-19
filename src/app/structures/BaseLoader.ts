import fg from "fast-glob";
import { pathToFileURL } from "node:url";

export abstract class BaseLoader<T> {
    /**
     * Diretório onde o loader irá procurar os arquivos.
     */
    protected abstract readonly path: string;

    /**
     * Classe base que será utilizada para validar as exportações.
     */
    protected abstract readonly baseClass: abstract new (...args: any[]) => T;

    /**
     * Carrega todas as classes válidas encontradas no diretório.
     */
    protected async loadClasses(): Promise<T[]> {
        const files = await fg(this.path, {
            absolute: true,
            onlyFiles: true,
        });

        const instances: T[] = [];

        for (const file of files) {
            const module = await import(pathToFileURL(file).href);

            for (const exported of Object.values(module)) {
                if (typeof exported !== "function") {
                    continue;
                }

                try {
                    const instance = new (exported as new () => unknown)();

                    if (instance instanceof this.baseClass) {
                        instances.push(instance as T);
                    }
                } catch {
                    // Ignora exportações que não podem ser instanciadas
                }
            }
        }

        return instances;
    }
}