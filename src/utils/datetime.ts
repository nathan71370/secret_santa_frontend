const long = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
})

/** « samedi 20 décembre à 18:00 » */
export function formatDateTime(iso: string): string {
  return long.format(new Date(iso))
}

const pad = (n: number) => String(n).padStart(2, '0')

/** ISO UTC → valeur d'un <input type="datetime-local"> (heure locale). */
export function toLocalInput(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Valeur d'un <input type="datetime-local"> → ISO UTC. */
export function fromLocalInput(value: string): string {
  return new Date(value).toISOString()
}
