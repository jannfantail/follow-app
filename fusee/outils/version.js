// Prépare une mise à jour : node fusee/outils/version.js 1.4 "Nouveauté" "Autre nouveauté"
// Contrôle (CI) : node fusee/outils/version.js --verifier
const fs = require('fs'), path = require('path'), crypto = require('crypto'), vm = require('vm');
const web = path.join(__dirname, '../web'), out = path.join(web, 'version.json'), FILES = ['index.html', 'tex.js', 'game.js', 'ui.js'];
const read = f => fs.readFileSync(path.join(web, f)), sha = f => crypto.createHash('sha256').update(read(f)).digest('hex');
const [name, ...notes] = process.argv.slice(2);
for (const f of FILES.slice(1)) { new vm.Script(read(f).toString(), { filename: f }); if (/<\/script/i.test(read(f))) throw Error(`${f} contient </script`); }
const old = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out)) : { v: 0 };
if (name === '--verifier') {
  const bad = FILES.filter(f => old.files[f] !== sha(f));
  if (bad.length) { console.error(`Fichiers modifiés sans nouvelle version : ${bad.join(', ')}. Lancez fusee/outils/version.js.`); process.exit(1); }
  console.log(`Version ${old.nom} (${old.v}) : empreintes correctes`);
} else {
  if (!/^\d+(\.\d+)+$/.test(name || '') || !notes.length) { console.error('Usage : version.js 1.4 "Nouveauté" ["Autre nouveauté"]'); process.exit(1); }
  const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const html = read('index.html').toString().replace(/(<meta name="version" content=")[^"]*/, (_, a) => a + esc(name)).replace(/(<meta name="nouveautes" content=")[^"]*/, (_, a) => a + esc(notes.join('|')));
  fs.writeFileSync(path.join(web, 'index.html'), html);
  fs.writeFileSync(out, JSON.stringify({ v: old.v + 1, nom: name, shell: 1, files: Object.fromEntries(FILES.map(f => [f, sha(f)])) }, null, 1) + '\n');
  console.log(`Version ${name} prête (n° ${old.v + 1})`);
}
