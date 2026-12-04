export function getTodayKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatHijriDate(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  }
}

export function formatGregorianDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('ar-EG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function getGreetingByHour(date: Date = new Date()): {
  greeting: string;
  suggestion: string;
} {
  const hour = date.getHours();
  if (hour >= 4 && hour < 12) {
    return {
      greeting: 'صباحك طمأنينة بذكر الله',
      suggestion: 'ابدأ يومك بأذكار الصباح وتوكل على الله',
    };
  }
  if (hour >= 12 && hour < 16) {
    return {
      greeting: 'طاب يومك بذكر الله',
      suggestion: 'جدّد نشاط قلبك بالتسبيح والاستغفار',
    };
  }
  if (hour >= 16 && hour < 20) {
    return {
      greeting: 'مساؤك سكينة وحفظ من الله',
      suggestion: 'لا تنسَ قراءة أذكار المساء المباركة',
    };
  }
  return {
    greeting: 'ليلتك هادئة في حفظ الله',
    suggestion: 'اختم يومك بأذكار النوم وآية الكرسي',
  };
}

export function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function isTimeInRange(
  currentMinutes: number,
  startMinutes: number,
  endMinutes: number
): boolean {
  if (startMinutes === endMinutes) return false;
  if (startMinutes < endMinutes) {
    return currentMinutes >= startMinutes && currentMinutes < endMinutes;
  }
  // Wraps past midnight (e.g. 23:00 -> 04:30)
  return currentMinutes >= startMinutes || currentMinutes < endMinutes;
}

export function formatTimeArabic(timestamp: number): string {
  return new Intl.DateTimeFormat('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

export function getLast7DaysKeys(): { dateKey: string; label: string }[] {
  const result: { dateKey: string; label: string }[] = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const label = new Intl.DateTimeFormat('ar-EG', { weekday: 'short' }).format(d);
    result.push({
      dateKey: getTodayKey(d),
      label,
    });
  }
  return result;
}
