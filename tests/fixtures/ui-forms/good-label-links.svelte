<script>
  const id = $props.id();
  let { name, filters, value = $bindable() } = $props();
</script>

<!-- Interpolated ids match their label's for -->
<label for="{name}-select">Theme</label>
<select {name} id="{name}-select" bind:value>
  <option>Light</option>
</select>

<fieldset>
  <legend>Group by</legend>
  {#each filters as filter, index}
    <input type="radio" name={id} id="{id}-{index}" value={filter} />
    <label for="{id}-{index}">{filter}</label>
  {/each}
</fieldset>

<!-- A reusable input: its id comes from the caller, which renders the label -->
<input type="number" class="form-input" {id} min="0" max="90" bind:value />
