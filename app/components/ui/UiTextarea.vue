<script setup lang="ts">
/** Zone de texte accessible. */
const props = withDefaults(defineProps<{
  label: string
  modelValue: string
  hint?: string
  error?: string
  required?: boolean
  rows?: number
  maxlength?: number
}>(), { rows: 4 })

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const id = useId()
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <label :for="id" class="text-sm font-semibold text-ardoise-800">
      {{ props.label }}
      <span v-if="props.required" class="text-erreur" aria-hidden="true">*</span>
    </label>
    <textarea
      :id="id"
      :value="props.modelValue"
      :rows="props.rows"
      :required="props.required"
      :maxlength="props.maxlength"
      :aria-invalid="props.error ? 'true' : undefined"
      class="rounded-lg border border-ardoise-300 bg-white px-3 py-2.5 text-ardoise-900 placeholder:text-ardoise-400 focus:border-primaire-600 focus:outline-none focus:ring-2 focus:ring-primaire-600/20 resize-y"
      :class="props.error && 'border-erreur'"
      @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
    />
    <p v-if="props.hint && !props.error" class="text-xs text-ardoise-600">{{ props.hint }}</p>
    <p v-if="props.error" class="text-xs font-semibold text-erreur" role="alert">{{ props.error }}</p>
  </div>
</template>
