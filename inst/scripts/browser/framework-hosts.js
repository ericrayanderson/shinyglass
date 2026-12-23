const apps = {
  'querychat-demo.R':3981, 'teal-glass-demo.R':3982, 'shinyreact-glass':3983,
  'golem-glass':3984, 'rhino-glass':3985, 'feedback-glass.R':3986,
};
function frameworkServers() {
  return Object.entries(apps).map(([example,port])=>({
    command:'Rscript framework-app.R '+example+' '+port,
    url:'http://127.0.0.1:'+port, timeout:120000
  }));
}
module.exports={apps,frameworkServers};
