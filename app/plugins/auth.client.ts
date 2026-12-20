export default defineNuxtPlugin(async () => {
  const { load } = useAuth()
  await load()
})
