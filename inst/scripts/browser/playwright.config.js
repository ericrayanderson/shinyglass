const { defineConfig } = require('@playwright/test');

// route.fulfill() makes Chrome treat the document as a local-network
// initiator and block ws://127.0.0.1. The phone tests rewrite that
// document to stand in for main, so the Shiny socket has to be allowed.
function chromeArgs() {
  const args = JSON.parse(process.env.CHROME_ARGS || '[]');
  const feature = 'LocalNetworkAccessChecks';
  const flag = '--disable-features=';
  const index = args.findIndex((arg) => arg.startsWith(flag));
  if (index === -1) args.push(flag + feature);
  else if (!args[index].slice(flag.length).split(',').includes(feature)) args[index] += ',' + feature;
  return args;
}

module.exports = defineConfig({
  testDir: '.',
  testMatch: '*.spec.js',
  use: { headless: true },
  projects: (process.env.GLASS_BROWSERS || 'chromium').split(',').map(browserName => ({
    name: browserName,
    use: {
      browserName,
      ...(browserName === 'chromium' ? { launchOptions: { executablePath: process.env.CHROME_PATH, args: chromeArgs() } } : {}),
    },
  })),
  reporter: 'list',
  workers: (process.env.RUN_SHINY_TESTS || process.env.RUN_COMPAT_TESTS || process.env.RUN_CHAT_TESTS || process.env.RUN_PHONE_TESTS) ? 1 : undefined,
  timeout: 45000,
  webServer: (() => {
    const servers = [];
    if (process.env.RUN_VIZ) servers.push({command:'Rscript viz-host.R',
      url:'http://127.0.0.1:4266',timeout:90000});
    if (process.env.RUN_PREVIEW) {
      servers.push({command:'Rscript -e "shinyglass::glass_preview(\'preview\', port=4264, launch.browser=FALSE)"',
        url:'http://127.0.0.1:4264',timeout:90000});
      servers.push({command:'Rscript -e "shinyglass::glass_preview(\'preview-split\', port=4267, launch.browser=FALSE)"',
        url:'http://127.0.0.1:4267',timeout:90000});
      servers.push({command:'python -m shinyglass preview --port 4265',
        url:'http://127.0.0.1:4265',timeout:90000});
    }
    if (process.env.RUN_COMMUNITY) {
      const cases=require('../../../pkgdown/assets/community/examples.json');
      cases.forEach((item,index)=>{
        const port=4230+index;
        servers.push({command:'Rscript community-app.R '+(index+1)+' '+port,
          url:'http://127.0.0.1:'+port,timeout:140000});
      });
    }
    if (process.env.RUN_DOCS) servers.push({
      command:'python ../../../tools/studio.py && python -m http.server 4199 --bind 127.0.0.1 --directory ../../../pkgdown/assets',
      url:'http://127.0.0.1:4199/gallery/',timeout:30000,stdout:'ignore',stderr:'ignore'
    });
    if (process.env.RUN_DIAGNOSTICS) {
      for (const [runner,port] of [['Rscript diagnostics-host.R',4195],['python diagnostics-host.py',4196]]) {
        servers.push({command:runner,url:'http://127.0.0.1:'+port,timeout:90000});
      }
    }
    if (process.env.RUN_PROJECTS) {
      for (const [runner,port] of [['Rscript project-host.R',4185],['python project-host.py',4186]]) {
        for (const [template,offset] of [['mobile',0],['dashboard',2],['desktop',8]]) {
          const address=port+offset;
          servers.push({command:runner+' '+template+' '+address,
            url:'http://127.0.0.1:'+address,timeout:90000});
        }
      }
    }
    if (process.env.RUN_REPORT) {
      servers.push({command:'python -m http.server 3999 --bind 127.0.0.1 --directory ../../../frontend/dist/quality',
        url:'http://127.0.0.1:3999',timeout:30000,stdout:'ignore',stderr:'ignore'});
    }
    if (process.env.RUN_SOAK) {
      for (const [variant,port] of [['glass',3976],['plain',3977]]) {
        servers.push({command:'Rscript session-app.R url '+port+' '+variant,url:'http://127.0.0.1:'+port,timeout:90000});
      }
    }
    if (process.env.RUN_SESSIONS) {
      for (const [store,port] of [['url',3974],['server',3975]]) {
        servers.push({command:'Rscript session-app.R '+store,url:'http://127.0.0.1:'+port,timeout:90000});
      }
    }
    if (process.env.RUN_PORTABLE_SITES) {
      for (const [name,port] of [['formats',3973],['live',3988]]) {
        servers.push({
          command:'python -m http.server '+port+' --bind 127.0.0.1 --directory ../../../frontend/dist/portable/'+name,
          url:'http://127.0.0.1:'+port,
          stdout:'ignore',stderr:'ignore',timeout:30000
        });
      }
    }
    if (process.env.RUN_STATIC_R) servers.push({
      command:"Rscript static-app.R", url:"http://127.0.0.1:3971", timeout:90000
    });
    if (process.env.RUN_PYTHON) servers.push({
      command:"python -m shiny run --port 3972 portable_app.py", url:"http://127.0.0.1:3972", timeout:90000
    });
    if (process.env.RUN_PYTHON) servers.push({
      command: "python -m shiny run --port 3960 python_app.py", url: "http://127.0.0.1:3960", timeout: 90000
    });
    servers.push(...require('./adoption-hosts').adoptionServers(process.env));
    if (process.env.RUN_FRAMEWORKS) servers.push(...require('./framework-hosts').frameworkServers());
    if (process.env.RUN_GALLERY) servers.push({ command: "Rscript gallery-app.R", url: "http://127.0.0.1:3952", timeout: 90000 });
    if (process.env.RUN_MOBILE) servers.push({ command: "Rscript mobile-app.R", url: "http://127.0.0.1:"+(process.env.GLASS_MOBILE_PORT||3953), timeout: 90000 });
    if (process.env.RUN_BSLIB) servers.push({ command: "Rscript bslib-app.R", url: "http://127.0.0.1:3954", timeout: 90000 });
    if (process.env.RUN_SHINY_TESTS) {
      servers.push({
        command: 'Rscript shiny-app.R',
        url: 'http://127.0.0.1:3941',
        timeout: 120000,
        reuseExistingServer: false,
      });
    }
    if (process.env.RUN_COMPAT_TESTS) {
      servers.push({
        command: 'Rscript compat-app.R',
        url: 'http://127.0.0.1:3942',
        timeout: 180000,
        reuseExistingServer: false,
      });
    }
    if (process.env.RUN_PHONE_TESTS) {
      const phoneApps = [
        [3945, 'inst/examples/demo-app.R'],
        [3946, 'inst/examples/bslib-dashboard.R'],
        [3947, 'inst/examples/inputs-gallery.R'],
        [3948, 'inst/shinyapps/olympic-medals/app-glass.R'],
        [3949, 'inst/examples/shinychat-glass'],
      ];
      for (const [port, app] of phoneApps) {
        servers.push({
          command: `SHINYGLASS_PHONE_PORT=${port} SHINYGLASS_PHONE_APP=${app} Rscript phone-preview-app.R`,
          url: `http://127.0.0.1:${port}`,
          timeout: 180000,
          reuseExistingServer: false,
        });
      }
    }
    if (process.env.RUN_CHAT_TESTS) {
      servers.push({
        command: 'Rscript chat-app.R',
        url: 'http://127.0.0.1:3943',
        timeout: 180000,
        reuseExistingServer: false,
      });
      servers.push({
        command: 'SHINYGLASS_CHAT_MOCK_LIVE=1 SHINYGLASS_CHAT_PORT=3944 Rscript chat-app.R',
        url: 'http://127.0.0.1:3944',
        timeout: 180000,
        reuseExistingServer: false,
      });
    }
    return servers.length ? servers : undefined;
  })(),
});
