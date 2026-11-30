/**
 * Légère vibration au moment de cocher.
 * - Android : API Vibration.
 * - iPhone (iOS 18+) : Safari n'a pas cette API, mais un clic sur un
 *   <input type="checkbox" switch> déclenche le retour haptique système.
 * Doit être appelée directement dans un gestionnaire de toucher.
 */
export function vibrer(): void {
  if (typeof navigator.vibrate === 'function') {
    navigator.vibrate(10)
    return
  }
  const label = document.createElement('label')
  label.ariaHidden = 'true'
  label.style.display = 'none'
  const input = document.createElement('input')
  input.type = 'checkbox'
  input.setAttribute('switch', '')
  label.appendChild(input)
  document.head.appendChild(label)
  label.click()
  label.remove()
}
