import { describe, expect, it } from 'vitest'
import { normalize } from './match'

describe('normalize', () => {
  it('ignoruje velikost písmen, diakritiku a oddělovače', () => {
    expect(normalize('  Švestka ')).toBe('svestka')
    expect(normalize('Visual-Basic')).toBe('visualbasic')
    expect(normalize('Node.js')).toBe('nodejs')
    expect(normalize('„Hello world“')).toBe('helloworld')
  })

  it('nechá +, # a * (C++, C#)', () => {
    expect(normalize('C++')).toBe('c++')
    expect(normalize('C#')).toBe('c#')
    expect(normalize('void*')).toBe('void*')
  })

  it('u číselných otázek vezme první číslo', () => {
    expect(normalize('port 443', { num: true })).toBe('443')
    expect(normalize('0080', { num: true })).toBe('80')
    expect(normalize('žádné', { num: true })).toBe('')
  })

  it('sjednotí zápis klávesových zkratek', () => {
    const k = { keys: true }
    expect(normalize('Ctrl + Alt + Delete', k)).toBe('ctrlaltdel')
    expect(normalize('control-c', k)).toBe('ctrlc')
    expect(normalize('Windows+L', k)).toBe(normalize('Win+L', k))
    expect(normalize('⌘+Q', k)).toBe('cmdq')
  })

  it('„Windows 1.0“ a „Windows 10“ splynou (proto je hlídá kontrola slovníků)', () => {
    expect(normalize('Windows 1.0')).toBe(normalize('Windows 10'))
  })
})
