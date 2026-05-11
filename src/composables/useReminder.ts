import type { Card } from '@/models/card'

export function getExpiringCards(cards: Card[], withinDays: number): Card[] {
  const now = Date.now()
  const threshold = withinDays * 24 * 60 * 60 * 1000
  return cards.filter(card => {
    if (!card.expiryDate || card.isDeleted) return false
    const expiry = new Date(card.expiryDate).getTime()
    return expiry > now && expiry - now <= threshold
  })
}

export function useReminder() {
  function requestNotificationPermission(): void {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }

  function scheduleReminders(cards: Card[]): void {
    if (typeof window === 'undefined') return
    const thirtyDays = getExpiringCards(cards, 30)
    const sevenDays = getExpiringCards(cards, 7)
    const oneDay = getExpiringCards(cards, 1)

    if (oneDay.length > 0) {
      showNotification(`${oneDay.length} 张卡片明天到期！`)
    } else if (sevenDays.length > 0) {
      showNotification(`${sevenDays.length} 张卡片 7 天内到期`)
    } else if (thirtyDays.length > 0) {
      showNotification(`${thirtyDays.length} 张卡片 30 天内到期`)
    }
  }

  function showNotification(body: string): void {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      new Notification('Cred-Vault 到期提醒', { body })
    }
  }

  return { requestNotificationPermission, scheduleReminders }
}
