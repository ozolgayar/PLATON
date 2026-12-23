declare module 'epubjs' {
  export interface EpubLocation {
    start?: { cfi?: string; displayed?: { page?: number } }
    end?: { cfi?: string }
  }

  export interface Rendition {
    display(target?: string): Promise<void>
    next(): Promise<void>
    prev(): Promise<void>
    currentLocation(): EpubLocation
    destroy(): void
    on(event: string, callback: (value: EpubLocation) => void): void
  }

  export interface Book {
    renderTo(element: HTMLElement, options?: { width?: string | number; height?: string | number }): Rendition
    loaded: {
      navigation: Promise<{ toc?: { label?: string; href?: string }[] }>
    }
    destroy(): void
  }

  export default function ePub(input: string | ArrayBuffer): Book
}