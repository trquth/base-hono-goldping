const TIME_ZONE = 'Asia/Ho_Chi_Minh'

/** Today as `dd/mm/yyyy` in Vietnam time (the Worker itself runs in UTC). */
export function vietnamToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric' }).format(now)
}
