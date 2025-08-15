<script lang="ts">
  import UnlayerEditor from "./lib/UnlayerEditor.svelte";
  import initialDesign from "./sample-design.json";
  let editorRef: InstanceType<typeof UnlayerEditor> | null = null;

  let htmlPreview = "";
  let jsonPreview = "";
  let errorMsg = "";
  let loaded = false;

  function handleLoaded() {
    loaded = true;
    errorMsg = "";
  }

  function handleDesignUpdated(e: CustomEvent<{ design: any }>) {
    jsonPreview = JSON.stringify(e.detail.design, null, 2);
  }

  async function handleExport() {
    const payload = await editorRef?.exportHtml();
    if (payload) {
      htmlPreview = payload.html;
      jsonPreview = JSON.stringify(payload.design, null, 2);
    }
  }

  async function handleLoadSample() {
    try {
      await editorRef?.loadDesign(initialDesign as any);
    } catch (e) {
      errorMsg = "Failed to load sample design.";
    }
  }

  function handleError(e: CustomEvent<{ message: string }>) {
    errorMsg = e.detail.message || "Unknown error";
  }
</script>

<main style="display:flex; height:100vh; gap:12px;">
  <section style="flex: 2; min-width: 0; display:flex; flex-direction:column;">
    <header
      style="display:flex; gap:8px; padding:8px; align-items:center; border-bottom:1px solid #ddd;"
    >
      <button on:click={handleLoadSample} disabled={!loaded}>Load Sample</button
      >
      <button on:click={handleExport} disabled={!loaded}>Export HTML</button>
      {#if !loaded}<span>Loading editor…</span>{/if}
      {#if errorMsg}<span style="color:crimson;">{errorMsg}</span>{/if}
    </header>

    <div style="flex:1; min-height:0;">
      <UnlayerEditor
        bind:this={editorRef}
        options={{ displayMode: "email", locale: "en-US" }}
        tools={{ whitelist: [], blacklist: [] }}
        design={null}
        on:loaded={handleLoaded}
        on:design-updated={handleDesignUpdated}
        on:error={handleError}
        on:export-html={() => {}}
        className="bordered"
      />
    </div>
  </section>

  <aside
    style="flex:1; min-width:280px; display:flex; flex-direction:column; border-left:1px solid #eee;"
  >
    <h3 style="margin:12px;">Preview</h3>
    <details style="margin:0 12px 12px;">
      <summary>HTML</summary>
      <div
        style="border:1px solid #ddd; padding:8px; height:200px; overflow:auto;"
      >
        {@html htmlPreview}
      </div>
    </details>

    <details open style="margin:0 12px 12px; flex:1; overflow:auto;">
      <summary>Design JSON</summary>
      <pre
        style="border:1px solid #ddd; padding:8px; height:100%; overflow:auto;">{jsonPreview}</pre>
    </details>
  </aside>
</main>

<style>
  button {
    padding: 6px 10px;
    color: white;
    background-color: brown;
  }
  main {
    font-family:
      system-ui,
      -apple-system,
      Segoe UI,
      Roboto,
      Cantarell,
      "Helvetica Neue",
      Arial,
      "Noto Sans",
      "Apple Color Emoji",
      "Segoe UI Emoji",
      "Segoe UI Symbol";
  }
</style>
