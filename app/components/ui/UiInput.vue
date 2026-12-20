<script setup lang="ts">
/** Champ texte accessible : label + hint + erreur + focus visible. */
const props = withDefaults(defineProps<{
  label: string
  modelValue: string
  type?: string
  hint?: string
  error?: string
  required?: boolean
  autocomplete?: string
  placeholder?: string
  min?: string
  max?: string
}>(), { type: 'text' })

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const id = useId()
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <label :for="id" class="text-sm font-semibold text-ardoise-800">
      {{ props.label }}
      <span v-if="props.required" class="text-erreur" aria-hidden="true">*</span>
    </label>
    <input
      :id="id"
      :type="props.type"
      :value="props.modelValue"
      :required="props.required"
      :autocomplete="props.autocomplete"
      :placeholder="props.placeholder"
      :min="props.min"
      :max="props.max"
      :aria-invalid="props.error ? 'true' : undefined"
      :aria-describedby="props.error ? `${id}-erreur` : props.hint ? `${id}-hint` : undefined"
      class="rounded-lg border border-ardoise-300 bg-white px-3 py-2.5 text-ardoise-900 placeholder:text-ardoise-400 focus:border-primaire-600 focus:outline-none focus:ring-2 focus:ring-primaire-600/20"
      :class="props.error && 'border-erreur'"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    >
    <p v-if="props.hint && !props.error" :id="`${id}-hint`" class="text-xs text-ardoise-600">{{ props.hint }}</p>
    <p v-if="props.error" :id="`${id}-erreur`" class="text-xs font-semibold text-erreur" role="alert">{{ props.error }}</p>
  </div>
</template>
