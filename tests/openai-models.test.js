import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

for (const path of ['firefox/background.js', 'chrome/background.js']) {
  test(`${path} offers GPT-6.1 Terra alongside existing OpenAI models`, () => {
    let listener;
    const api = {
      runtime: {
        onInstalled: { addListener() {} }, onStartup: { addListener() {} },
        onMessage: { addListener(fn) { listener = fn; } }
      },
      contextMenus: { onClicked: { addListener() {} } },
      commands: { onCommand: { addListener() {} } }
    };
    const context = vm.createContext({ browser: api, chrome: api, console });
    vm.runInContext(fs.readFileSync(path, 'utf8'), context, { filename: path });
    let response;
    listener({ action: 'getModels' }, {}, value => { response = value; });
    const ids = Array.from(response.models.openai, model => model.id);
    assert.ok(ids.includes('gpt-6.1-terra'));
    assert.ok(ids.includes('gpt-5.6-terra'));
    assert.ok(ids.includes('gpt-5.6-luna'));
    const openrouterIds = Array.from(response.models.openrouter, model => model.id);
    assert.ok(openrouterIds.includes('~openai/gpt-luna-latest'));
    assert.ok(openrouterIds.includes('~openai/gpt-mini-latest'));
    const haikuIndex = openrouterIds.indexOf('~anthropic/claude-haiku-latest');
    assert.deepEqual(openrouterIds.slice(haikuIndex, haikuIndex + 3), [
      '~anthropic/claude-haiku-latest',
      '~anthropic/claude-sonnet-latest',
      '~anthropic/claude-opus-latest'
    ]);
  });
}
