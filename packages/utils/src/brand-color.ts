/**
 * The main colour of this deployment, next to the NEXT_PUBLIC_BRAND_* wording in ./brand.
 *
 * NEXT_PUBLIC_BRAND_COLOR is a hex colour such as "#C2410C". Left unset (or not a 6-digit hex colour) it is RECI Transport's
 * green with its existing hover and light shades, so a deployment that sets nothing looks exactly as before. For another
 * colour the two shades are derived from it. Read at build time, like the other NEXT_PUBLIC_ values.
 *
 * The pages use it through CSS variables (--brand-primary, --brand-primary-hover, --brand-primary-light, set by
 * brandColorCss in each app's root layout and used by the Tailwind colour "primary"). Places where CSS variables do not
 * work (e-mails, the social preview image, the Stripe payment form, calendar data) use the hex values directly.
 */
export interface BrandColor {
  /** Buttons, links, highlights: "#407E3C". */
  primary: string
  /** Hover and pressed state, darker: "#356834". */
  hover: string
  /** Soft accents, lighter: "#5A9E56". */
  light: string
}

export const DEFAULT_BRAND_COLOR: BrandColor = { primary: '#407E3C', hover: '#356834', light: '#5A9E56' }

const HEX = /^#[0-9a-f]{6}$/i

function mix(hex: string, toward: number, amount: number): string {
  const n = parseInt(hex.slice(1), 16)
  const ch = [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (toward - c) * amount))
  return '#' + ch.map((c) => c.toString(16).padStart(2, '0')).join('').toUpperCase()
}

/** The colour set for an environment value: the default for nothing or anything that is not a 6-digit hex colour. */
export function brandColorFrom(value: string | undefined): BrandColor {
  const v = value?.trim()
  if (!v || !HEX.test(v) || v.toUpperCase() === DEFAULT_BRAND_COLOR.primary) return { ...DEFAULT_BRAND_COLOR }
  const primary = v.toUpperCase()
  return { primary, hover: mix(primary, 0, 0.18), light: mix(primary, 255, 0.22) }
}

/** The CSS variables for a colour set, for a <style> tag in the root layout. Only validated hex values reach it. */
export function brandColorCss(c: BrandColor): string {
  return `:root{--brand-primary:${c.primary};--brand-primary-hover:${c.hover};--brand-primary-light:${c.light}}`
}

/** This deployment's colours. The variable is named in full so Next.js can put the value into browser code. */
export const brandColor: BrandColor = brandColorFrom(process.env.NEXT_PUBLIC_BRAND_COLOR)
