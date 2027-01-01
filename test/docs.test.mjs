import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'

test('copied quick-start prompts point to the public guide or the runnable pear example', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  const demos = readFileSync(new URL('../docs/demos.md', import.meta.url), 'utf8')
  const section = readme.split('## Try this in your project\n')[1].split('\n## ')[0]
  const prompts = [...section.matchAll(/^```text\n([\s\S]*?)^```$/gm)].map(match => match[1])
  const repository = 'https://github.com/mattchan-dev/SnufflePig'
  const guide = 'docs/agent-guide.md'
  assert.ok(prompts[0].includes('[A situation or goal]'))
  for (const page of [readme, demos]) {
    const intro = page.split('<details>')[0]
    assert.ok(intro.includes(prompts[0]), 'The same starter prompt must be visible before expanding any examples')
  }
  assert.ok(prompts.some(prompt => prompt.includes(repository + '/blob/main/' + guide)))
  const example = prompts.find(prompt => prompt.includes('node snuffle.mjs run pear --json'))
  assert.ok(example?.includes(repository) && example.includes(guide))
  for (const prompt of prompts) {
    assert.ok(prompt.includes(repository) && prompt.includes(guide), 'Each prompt needs its own starting point')
    assert.doesNotMatch(prompt, /\.\.\/|\/demo\//)
  }
})

test('the guide, images, blueprint and example links work in a standalone checkout', () => {
  for (const path of ['README.md', 'BLUEPRINT.md', 'CONTRIBUTING.md', 'docs/case-studies.md',
    'docs/agent-guide.md', 'docs/demos.md', 'docs/quick-guide.html']) {
    const url = new URL('../' + path, import.meta.url)
    const text = readFileSync(url, 'utf8')
    for (const [, link] of text.matchAll(/(?:\]\(|(?:src|href)=")([^)"\s]+)/g)) {
      if (link.startsWith('https://')) continue
      const destination = new URL(link, url)
      assert.equal(destination.protocol, 'file:')
      assert.ok(existsSync(destination), path + ' points to ' + link)
      if (destination.hash && destination.pathname.endsWith('.md')) {
        const headings = readFileSync(destination, 'utf8').matchAll(/^#+ (.+)$/gm)
        const anchors = [...headings].map(([, heading]) =>
          '#' + heading.toLowerCase().replace(/[^a-z0-9 -]/g, '').replaceAll(' ', '-'))
        assert.ok(anchors.includes(destination.hash), path + ' points to a missing section ' + link)
      }
    }
  }
})
