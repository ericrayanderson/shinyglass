// Lint compiled closures. Source fragments intentionally share a lexical scope.
import fs from 'node:fs';
import { ESLint } from 'eslint';
import globals from 'globals';
import stylelint from 'stylelint';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const js = new ESLint({ overrideConfigFile: true, overrideConfig: {
  languageOptions: {sourceType: 'module', globals: {
    ...globals.browser, ...globals.jquery, Shiny:'readonly', bootstrap:'readonly'
  }},
  rules: {
    'no-undef':'error', 'no-dupe-keys':'error', 'no-duplicate-case':'error',
    'no-unreachable':'error', 'no-const-assign':'error', 'no-cond-assign':'error',
    'valid-typeof':'error', 'no-redeclare':'error', 'no-fallthrough':'error'
  }
}});
for (const name of ['../../frontend/delivery/lens-loader.js','shiny-glass.js', 'glass-ios27.js', 'glass-lens.js', 'glass-mobile.js', 'glass-appearance.js', 'glass-workspace.js', 'glass-diagnostics.js', 'glass-intensity-head.js', 'shinyglass-react.js']) {
  const code = fs.readFileSync('../../js/' + name, 'utf8');
  const reports = await js.lintText(name === 'glass-intensity-head.js' ? '(function(root, intensity){\n' + code + '\n})' : code);
  if (reports.some(r => r.errorCount)) {
    console.error(name, (await js.loadFormatter('stylish')).format(reports));
    process.exitCode = 1;
  }
}
const website = '../../../pkgdown/';
const webSources = fs.readdirSync(website,{recursive:true})
  .filter(file => !file.includes('engine/') && /[.](js|css)$/.test(file))
  .map(file => website + file);
for (const path of webSources.filter(file => file.endsWith('.js'))) {
  const reports = await js.lintText(fs.readFileSync(path,'utf8'));
  if (reports.some(r => r.errorCount)) {
    console.error(path, (await js.loadFormatter('stylish')).format(reports));
    process.exitCode = 1;
  }
}
for (const path of ['../../scss/glass.scss','../../../frontend/diagnostics/panel.css', ...webSources.filter(file => file.endsWith('.css'))]) {
  const css = await stylelint.lint({
    code: fs.readFileSync(path, 'utf8'),
    customSyntax: require.resolve('postcss-scss'),
    config: {rules: {
      'color-no-invalid-hex':true, 'block-no-empty':true,
      'declaration-block-no-duplicate-properties': [true, {ignore:['consecutive-duplicates-with-different-values']}],
      'string-no-newline':true
    }}
  });
  if (css.errored) {
    for (const result of css.results) console.error(path,result.warnings);
    process.exitCode = 1;
  }
}
