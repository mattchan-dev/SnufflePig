import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'

const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
const demos = readFileSync(new URL('../docs/demos.md', import.meta.url), 'utf8')

test('copied quick-start prompts point to the public guide or the runnable pear example', () => {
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

test('the README and demo guide offer the same three filled-in project prompts', () => {
  const questions = [...readme.matchAll(/^(What .+?\?) \[.+\]$/gm)].map(match => match[1])
  assert.equal(questions.length, 5)
  const names = ['PressZero', 'the pear’s behavior', 'the pear’s arm design']
  const examples = page => [...page.matchAll(/<details>([\s\S]*?)<\/details>/g)]
    .map(match => match[1]).filter(block => block.includes('See a filled-in example'))
  const blocks = examples(readme)
  assert.deepEqual(examples(demos), blocks)
  assert.equal(blocks.length, names.length)
  assert.match(blocks[0], /What must stay the same\? .*current app build/)
  assert.match(blocks[0], /routine call and a version with one curveball/)
  blocks.forEach((block, index) => {
    assert.ok(block.includes('See a filled-in example with ' + names[index]))
    const prompt = block.split('```text\n')[1].split('```')[0]
    const answers = [...prompt.matchAll(/^(What .+?\?) (.+)$/gm)]
    assert.deepEqual(answers.map(match => match[1]), questions)
    assert.doesNotMatch(prompt, /\[/)
  })
})

test('the README leads to the PressZero replay with a still and an inline animation', () => {
  assert.ok(readme.includes('(docs/demos.md#replay-a-saved-call)'))
  const replay = demos.split('### Replay a saved call\n')[1].split('\n## ')[0]
  assert.match(replay, /!\[.+\]\(images\/demos\/presszero-replay\.gif\)/)
  assert.ok(replay.includes('(images/demos/presszero-replay.png)'))
  assert.ok(replay.includes('simulated app states'))
  assert.ok(replay.includes('current app generating its own summary'))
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
