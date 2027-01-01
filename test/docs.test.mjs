import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'

test('the guide, images, blueprint and example links work in a standalone checkout', () => {
  for (const path of ['README.md', 'BLUEPRINT.md', 'CONTRIBUTING.md', 'docs/case-studies.md',
    'docs/agent-guide.md', 'docs/quick-guide.html']) {
    const url = new URL('../' + path, import.meta.url)
    const text = readFileSync(url, 'utf8')
    for (const [, link] of text.matchAll(/(?:\]\(|(?:src|href)=")([^)"\s]+)/g)) {
      if (link.startsWith('https://')) continue
      const destination = new URL(link, url)
      assert.equal(destination.protocol, 'file:')
      assert.ok(existsSync(destination), path + ' points to ' + link)
    }
  }
})
