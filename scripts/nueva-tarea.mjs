#!/usr/bin/env node
// Crea (o retoma) la rama de una tarea desde `development` actualizado en los
// repos hijos indicados. Uso, desde la raíz nutria/:
//
//   npm run tarea -- T57-TituloTarea backend frontend
//
// Repos: backend | ia | frontend (o el nombre completo, nutria-backend, etc.).
//
// Por repo:
//   - Si la rama ya existe, la retoma (git switch) y no toca nada más.
//   - Si estás en `development`, la actualiza con fast-forward desde
//     origin/development y crea la rama ahí. Los cambios sin commitear viajan a
//     la rama nueva (sirve para rescatar trabajo empezado por error en development).
//   - Si estás en otra rama con cambios sin commitear, frena: esos cambios son de
//     otra tarea y no se mezclan.
//   - Nunca hace commit, push, stash ni reset.
//
// Es Node y no un .sh porque, desde PowerShell/cmd, `bash` suele resolver al de
// WSL en vez del de Git.

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');

const ALIAS = {
  backend: 'nutria-backend',
  'nutria-backend': 'nutria-backend',
  ia: 'nutria-ia',
  'nutria-ia': 'nutria-ia',
  frontend: 'nutria-frontend',
  'nutria-frontend': 'nutria-frontend',
};

const [rama, ...repos] = process.argv.slice(2);

if (!rama || repos.length === 0) {
  console.error('Uso: npm run tarea -- T<N>-TituloTarea <backend|ia|frontend>...');
  process.exit(2);
}

if (!/^T\d*-\S+$/u.test(rama)) {
  console.error(`Nombre de rama inválido: '${rama}'. Formato: T<N>-TituloTarea (sin espacios).`);
  process.exit(2);
}

// Corre git en `dir`. Con `silencioso` captura la salida en vez de mostrarla.
function git(dir, args, { silencioso = false } = {}) {
  const r = spawnSync('git', ['-C', dir, ...args], {
    encoding: 'utf8',
    stdio: silencioso ? 'pipe' : 'inherit',
  });
  return { ok: r.status === 0, salida: (r.stdout ?? '').trim() };
}

function fallar(mensaje) {
  console.error(`   ${mensaje}`);
  return false;
}

function prepararRepo(repo) {
  const dir = join(raiz, repo);
  console.log(`== ${repo}`);

  if (!existsSync(dir) || !git(dir, ['rev-parse', '--is-inside-work-tree'], { silencioso: true }).ok) {
    return fallar(`no es un repo git: ${dir}`);
  }

  if (!git(dir, ['fetch', '--quiet', 'origin', 'development']).ok) {
    console.error('   aviso: no se pudo hacer fetch de origin; sigo con lo que hay en local.');
  }

  if (git(dir, ['show-ref', '--verify', '--quiet', `refs/heads/${rama}`], { silencioso: true }).ok) {
    if (!git(dir, ['switch', rama]).ok) return false;
    console.log(`   rama existente, retomada: ${rama}`);
    return true;
  }

  const sucio = () => git(dir, ['status', '--porcelain'], { silencioso: true }).salida !== '';
  const actual = git(dir, ['branch', '--show-current'], { silencioso: true }).salida;

  if (actual !== 'development') {
    if (sucio()) {
      return fallar(
        `estás en '${actual}' con cambios sin commitear; no los mezclo con ${rama}.\n` +
          '   Commitealos o guardalos y volvé a correr el comando.',
      );
    }
    if (!git(dir, ['switch', 'development']).ok) return false;
  }

  if (git(dir, ['rev-parse', '--verify', '--quiet', 'origin/development'], { silencioso: true }).ok) {
    if (!git(dir, ['merge', '--ff-only', '--quiet', 'origin/development']).ok) {
      return fallar(
        'no se pudo actualizar development con fast-forward desde origin/development\n' +
          '   (development local divergió, o un cambio sin commitear choca con lo nuevo).',
      );
    }
  }

  if (!git(dir, ['switch', '-c', rama]).ok) return false;
  const head = git(dir, ['rev-parse', '--short', 'HEAD'], { silencioso: true }).salida;
  console.log(`   rama creada desde development (${head}): ${rama}`);
  if (sucio()) console.log('   (los cambios sin commitear que había quedaron en esta rama)');
  return true;
}

let fallos = 0;
for (const r of repos) {
  const repo = ALIAS[r];
  if (!repo) {
    console.error(`Repo desconocido: '${r}' (usá backend, ia o frontend).`);
    fallos++;
    continue;
  }
  if (!prepararRepo(repo)) fallos++;
}

process.exit(fallos === 0 ? 0 : 1);
