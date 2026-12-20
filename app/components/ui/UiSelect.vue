<script setup lang="ts">
/** Liste déroulante thémée (les <select> natifs étaient le point faible de Plume — ici thémés et testés). */
const props = defineProps<{
  label: string
  modelValue: string
  options: { value: string; label: string }[]
  hint?: string
  required?: boolean
}>()

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const id = useId()
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <label :for="id" class="text-sm font-semibold text-ardoise-800">
      {{ props.label }}
      <span v-if="props.required" class="text-erreur" aria-hidden="true">*</span>
    </label>
    <select
      :id="id"
      :value="props.modelValue"
      :required="props.required"
      class="rounded-lg border border-ardoise-300 bg-white px-3 py-2.5 text-ardoise-900 focus:border-primaire-600 focus:outline-none focus:ring-2 focus:ring-primaire-600/20"
      @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)"
    >
      <option v-for="option in props.options" :key="option.value" :value="option.value">{{ option.label }}</option>
    </select>
    <p v-if="props.hint" class="text-xs text-ardoise-600">{{ props.hint }}</p>
  </div>
</template>
