/**
 * Utilitário seguro para acesso ao localStorage que previne DOMException
 * Usado para evitar erros em contextos onde localStorage pode não estar disponível
 */

export class SafeStorage {
  private static isAvailable(): boolean {
    try {
      return typeof window !== 'undefined' && 
             typeof window.localStorage !== 'undefined' &&
             window.localStorage !== null;
    } catch {
      return false;
    }
  }

  static getItem(key: string): string | null {
    try {
      if (!this.isAvailable()) {
        return null;
      }
      return localStorage.getItem(key);
    } catch (error) {
      console.warn(`SafeStorage: Erro ao acessar localStorage para chave "${key}":`, error);
      return null;
    }
  }

  static setItem(key: string, value: string): boolean {
    try {
      if (!this.isAvailable()) {
        return false;
      }
      localStorage.setItem(key, value);
      return true;
    } catch (error) {
      console.warn(`SafeStorage: Erro ao definir localStorage para chave "${key}":`, error);
      return false;
    }
  }

  static removeItem(key: string): boolean {
    try {
      if (!this.isAvailable()) {
        return false;
      }
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.warn(`SafeStorage: Erro ao remover localStorage para chave "${key}":`, error);
      return false;
    }
  }

  static clear(): boolean {
    try {
      if (!this.isAvailable()) {
        return false;
      }
      localStorage.clear();
      return true;
    } catch (error) {
      console.warn('SafeStorage: Erro ao limpar localStorage:', error);
      return false;
    }
  }

  // Métodos para JSON
  static getJSON(key: string): any {
    try {
      const value = this.getItem(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.warn(`SafeStorage: Erro ao fazer parse JSON para chave "${key}":`, error);
      return null;
    }
  }

  static setJSON(key: string, value: any): boolean {
    try {
      const jsonString = JSON.stringify(value);
      return this.setItem(key, jsonString);
    } catch (error) {
      console.warn(`SafeStorage: Erro ao stringify JSON para chave "${key}":`, error);
      return false;
    }
  }
}