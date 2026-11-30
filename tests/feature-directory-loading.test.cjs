const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const site = path.join(__dirname, '..', 'site');

test('the feature directory loads as ordered classic scripts for local HTML files', () => {
  const html = readFileSync(path.join(site, 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script\b([^>]*)><\/script>/g)]
    .map(([, attributes]) => ({
      attributes,
      src: attributes.match(/\bsrc=["']([^"']+)["']/)?.[1],
    }))
    .filter(({ src }) => /^\.\/feature-(catalog|directory)\.js$/.test(src));

  assert.deepEqual(scripts.map(({ src }) => src), [
    './feature-catalog.js',
    './feature-directory.js',
  ]);

  // Only registration needs a browser API; evaluation must not depend on module loading.
  const registrations = new Map();
  const context = vm.createContext({
    HTMLElement: class {},
    customElements: {
      define(name, element) {
        assert.equal(registrations.has(name), false);
        registrations.set(name, element);
      },
    },
  });

  for (const { attributes, src } of scripts) {
    assert.doesNotMatch(attributes, /\btype\s*=/i);
    assert.doesNotMatch(attributes, /\basync\b/i);
    assert.match(attributes, /\bdefer\b/i);
    const source = readFileSync(path.join(site, src), 'utf8');
    new vm.Script(source, { filename: src }).runInContext(context);
  }

  assert.equal(typeof registrations.get('vecto-feature-directory'), 'function');
  assert.ok(vm.runInContext('vectoFeatureCategories.length > 0', context));
});
