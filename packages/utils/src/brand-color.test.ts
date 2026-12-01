import { describe, expect, it } from 'vitest'
import { DEFAULT_BRAND_COLOR, brandColorCss, brandColorFrom } from './brand-color'

describe('brandColorFrom', () => {
  it('with nothing set, is exactly the green and shades RECI Transport has always used', () => {
    expect(brandColorFrom(undefined)).toEqual({ primary: '#407E3C', hover: '#356834', light: '#5A9E56' })
    expect(brandColorFrom('   ')).toEqual(DEFAULT_BRAND_COLOR)
    expect(brandColorFrom('#407e3c')).toEqual(DEFAULT_BRAND_COLOR)
  })

  it('refuses anything that is not a 6-digit hex colour, so nothing else can reach the CSS', () => {
    for (const bad of ['red', '#abc', '#12345g', '#C2410C;}body{display:none', 'url(x)', '#C2410C ']) {
      const c = brandColorFrom(bad)
      if (bad.trim() === '#C2410C') expect(c.primary).toBe('#C2410C')
      else expect(c).toEqual(DEFAULT_BRAND_COLOR)
    }
  })

  it('derives a darker hover and a lighter accent from another colour', () => {
    const c = brandColorFrom('#c2410c')
    expect(c.primary).toBe('#C2410C')
    expect(c.hover).toBe('#9F350A')
    expect(c.light).toBe('#CF6B41')
  })
})

describe('brandColorCss', () => {
  it('sets the three variables the theme reads', () => {
    expect(brandColorCss(brandColorFrom('#C2410C'))).toBe(
      ':root{--brand-primary:#C2410C;--brand-primary-hover:#9F350A;--brand-primary-light:#CF6B41}',
    )
  })
})
