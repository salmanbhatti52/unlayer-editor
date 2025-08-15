<script lang="ts">
  import type {
    UnlayerDesign,
    UnlayerInitOptions,
    ToolFilters,
    ExportPayload,
  } from "./types";
  import { onMount, onDestroy, createEventDispatcher } from "svelte";

  // ---------- Props ----------
  export let design: UnlayerDesign | null = null;
  export let tools: ToolFilters | null = null; // whitelist/blacklist
  export let options: UnlayerInitOptions = { displayMode: "email" };
  export let className: string = ""; // optional class

  // ---------- Internals ----------
  const dispatch = createEventDispatcher<{
    loaded: { editor: any };
    "design-updated": { design: UnlayerDesign };
    "export-html": ExportPayload;
    error: { message: string; error?: unknown };
  }>();

  let containerEl: HTMLDivElement | null = null;
  let unlayerRef: any = null; // window.unlayer
  let editor: any = null; // editor instance
  let destroyed = false;

  // Attempt to access global or ESM
  async function ensureUnlayer(): Promise<any> {
    if (typeof window !== "undefined" && (window as any).unlayer) {
      return (window as any).unlayer;
    }
    await injectScript("https://editor.unlayer.com/embed.js");
    if ((window as any).unlayer) return (window as any).unlayer;
    throw new Error("Unlayer failed to load from CDN.");
  }

  function injectScript(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(
        `script[src="${src}"]`
      ) as HTMLScriptElement | null;
      if (existing && (existing as any)._loaded) return resolve();
      const s = existing ?? document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = () => {
        (s as any)._loaded = true;
        resolve();
      };
      s.onerror = (e) => reject(e);
      if (!existing) document.head.appendChild(s);
    });
  }

  // Public methods (accessible via bind:this)
  export async function loadDesign(next: UnlayerDesign) {
    if (!editor) return;
    await editor.loadDesign(next);
  }

  export async function exportHtml(): Promise<ExportPayload | null> {
    if (!unlayerRef || !editor) return null;
    const [html, currentDesign] = await Promise.all([
      new Promise<string>((resolve) =>
        unlayerRef.exportHtml((data: any) => resolve(data.html))
      ),
      new Promise<UnlayerDesign>((resolve) =>
        unlayerRef.exportDesign((d: any) => resolve(d))
      ),
    ]);
    const payload = { html, design: currentDesign };
    dispatch("export-html", payload);
    return payload;
  }

  export function getEditor() {
    return editor;
  }

  // Lifecycle
  onMount(async () => {
    try {
      unlayerRef = await ensureUnlayer();
      if (!containerEl) throw new Error("Missing editor container");

      // base init options
      const initOptions: UnlayerInitOptions = {
        id: options?.id ?? "unlayer-editor",
        displayMode: options?.displayMode ?? "email",
        ...options,
      };

      // tools filters
      if (tools?.whitelist)
        (initOptions as any).tools = { whitelist: tools.whitelist };
      if (tools?.blacklist) {
        (initOptions as any).tools = {
          ...(initOptions as any).tools,
          // Unlayer uses `enabled` to restrict; we’ll pass blacklist via custom loader below
        };
      }

      // Create container id if absent
      if (!initOptions.id) initOptions.id = "unlayer-editor";

      // Assign id to the container element to match Unlayer requirement
      containerEl!.id = initOptions.id!;

      unlayerRef.init(initOptions);

      // Editor instance becomes available via unlayerRef
      editor = unlayerRef;

      // Event: editor ready
      unlayerRef.addEventListener("editor:ready", async () => {
        if (destroyed) return;

        // if blacklist specified, disable tools after ready
        if (tools?.blacklist?.length) {
          for (const t of tools.blacklist) {
            try {
              unlayerRef.disableTool && unlayerRef.disableTool(t);
            } catch {}
          }
        }
        // preload design if provided
        if (design) {
          try {
            await unlayerRef.loadDesign(design);
          } catch (e) {
            dispatch("error", {
              message: "Failed to load initial design",
              error: e,
            });
          }
        }
        dispatch("loaded", { editor: unlayerRef });
      });

      // Event: design updated
      unlayerRef.addEventListener("design:updated", () => {
        try {
          unlayerRef.exportDesign((d: UnlayerDesign) => {
            dispatch("design-updated", { design: d });
          });
        } catch (e) {
          // soft-fail; no dispatch on error
        }
      });
    } catch (e) {
      dispatch("error", {
        message: (e as Error)?.message ?? "Failed to init Unlayer",
        error: e,
      });
    }
  });

  onDestroy(() => {
    destroyed = true;
    try {
      // Unlayer does not expose a destroy; remove container to avoid leaks
      if (containerEl) {
        containerEl.replaceWith(containerEl.cloneNode(false));
        containerEl = null;
      }
    } catch {}
  });
</script>

<!-- Layout: fill parent -->
<div
  class={`unlayer-wrapper ${className}`}
  style="position:relative;width:100%;height:100%;min-height:400px;"
>
  <div bind:this={containerEl} style="position:absolute;inset:0;"></div>
</div>

<style>
  .unlayer-wrapper {
    display: block;
  }
</style>
