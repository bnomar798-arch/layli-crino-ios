// التطبيق الأصلي (Capacitor WebView): Android كيخدم من https://localhost
// وiOS من capacitor://localhost. فهاد الحالة الروابط النسبية ما كتخدمش
// وخاص الـAPI يكون دومين كامل، وزر تحميل APK ما خاصوش يبان.
export function isNativeApp(): boolean {
  if (typeof window === 'undefined') return false
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor
  return !!cap?.isNativePlatform?.() || /^capacitor:/.test(window.location.protocol)
}
