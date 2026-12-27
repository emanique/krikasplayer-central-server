// Writes the licence texts of every library inside the server and the web player to one file, as
// MIT, BSD, Apache and ISC ask for when the programs are given to others.
//   node packaging/library-licenses.mjs licenses/libraries.txt
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const run = (folder, program, ...args) => JSON.parse(execFileSync(program, args, {
    cwd: join(root, folder), encoding: 'utf8', maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'inherit'],
}));

const rust = (folder, first, ...platforms) => {
    const { packages, resolve } = run(folder, 'cargo', 'metadata', '--format-version', '1', '--locked',
        ...platforms.flatMap((platform) => ['--filter-platform', platform]));
    const nodes = new Map(resolve.nodes.map((node) => [node.id, node]));
    // What the tests need is not in the program.
    const used = new Set();
    const visit = (id) => {
        if (used.has(id)) return;
        used.add(id);
        nodes.get(id).deps.filter(({ dep_kinds }) => dep_kinds.some(({ kind }) => kind !== 'dev')).forEach(({ pkg }) => visit(pkg));
    };
    visit(packages.find(({ name, source }) => name === first && !source).id);
    return packages.filter(({ id, source }) => source && used.has(id)).map(({ name, version, license, repository, authors, manifest_path }) => ({
        name, version, license, url: repository, author: authors.join(', '), folder: dirname(manifest_path),
    }));
};

const script = () => Object.values(run('web', 'pnpm', 'licenses', 'list', '--prod', '--json')).flat().flatMap((library) =>
    library.paths.map((folder, i) => ({
        name: library.name, version: library.versions[i] ?? library.versions[0], license: library.license,
        url: library.homepage, author: library.author, folder,
    })));

const libraries = new Map([
    ...rust('server', 'server', 'x86_64-unknown-linux-gnu', 'x86_64-pc-windows-msvc'),
    ...rust('core', 'stremio-core-web', 'wasm32-unknown-unknown'),
    ...script(),
].map((library) => [`${library.name} ${library.version}`, library]));

// The same text is written once, under all the libraries that have it.
const texts = new Map();
const missing = [];
for (const [title, library] of [...libraries].sort(([a], [b]) => a.localeCompare(b, 'en'))) {
    const line = [title, library.license ?? 'licence in the text', library.author, library.url].filter(Boolean).join(' | ');
    const files = readdirSync(library.folder, { withFileTypes: true })
        .filter((file) => file.isFile() && /^(licen[cs]e|copying|notice|copyright|unlicense)/i.test(file.name));
    if (files.length === 0) missing.push(line);
    for (const { name } of files) {
        const text = readFileSync(join(library.folder, name), 'utf8').replace(/\r\n/g, '\n').trim();
        texts.set(text, [...(texts.get(text) ?? []), line]);
    }
}

const rule = '='.repeat(80);
writeFileSync(process.argv[2], [
    'Libraries inside the server and the web player of KriKas Player, with their licences.',
    ...[...texts].map(([text, names]) => `${rule}\n${[...new Set(names)].join('\n')}\n${rule}\n\n${text}`),
    `${rule}\nThese come without a licence file; the licence is the one their package names.\n${rule}\n\n${missing.join('\n')}`,
].join('\n\n') + '\n');
console.log(`${libraries.size} libraries, ${texts.size} texts, ${missing.length} without a file`);
