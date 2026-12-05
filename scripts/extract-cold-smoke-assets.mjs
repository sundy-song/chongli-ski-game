import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const zipPath = process.argv[2] || 'C:\\Users\\haha\\Desktop\\cold-smoke-main.zip';
const rootDir = process.cwd();
const outAssets = path.join(rootDir, 'public', 'assets', 'coldsmoke');
const outFonts = path.join(rootDir, 'public', 'fonts');

if (!fs.existsSync(zipPath)) {
  console.error(`Source zip not found: ${zipPath}`);
  process.exit(1);
}

fs.mkdirSync(outAssets, { recursive: true });
fs.mkdirSync(outFonts, { recursive: true });

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'coldsmoke-extract-'));

try {
  const psScript = `
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenRead('${zipPath.replace(/'/g, "''")}')
try {
  $tripoEntry = $zip.GetEntry('cold-smoke-main/src/08k_tripo.js')
  [System.IO.Compression.ZipFileExtensions]::ExtractToFile($tripoEntry, '${path.join(tmpDir, '08k_tripo.js').replace(/'/g, "''")}', $true)
  foreach ($f in @('CormorantGaramond.woff2', 'Jost.woff2', 'NotoSerifSC.woff2')) {
    $fe = $zip.GetEntry("cold-smoke-main/xhs/fonts/$f")
    $dest = Join-Path '${outFonts.replace(/'/g, "''")}' $f
    [System.IO.Compression.ZipFileExtensions]::ExtractToFile($fe, $dest, $true)
  }
} finally {
  $zip.Dispose()
}
`;
  execFileSync('powershell', ['-NoProfile', '-Command', psScript], { stdio: 'inherit' });

  const tripoSrc = fs.readFileSync(path.join(tmpDir, '08k_tripo.js'), 'utf8');

  const extractString = (name) => {
    const m = tripoSrc.match(new RegExp(`const\\s+${name}\\s*=\\s*"([^"]+)"`));
    if (!m) throw new Error(`Failed to locate ${name} in 08k_tripo.js`);
    return m[1];
  };

  // 1. Raw vertex/index buffer
  const meshB64 = extractString('MESH_B64');
  fs.writeFileSync(path.join(outAssets, 'tripo-mesh.bin'), Buffer.from(meshB64, 'base64'));

  // 2. PBR JPEG textures
  const writeDataUri = (varName, fileName) => {
    const uri = extractString(varName);
    const commaIdx = uri.indexOf(',');
    if (commaIdx < 0) throw new Error(`Invalid data URI for ${varName}`);
    fs.writeFileSync(path.join(outAssets, fileName), Buffer.from(uri.slice(commaIdx + 1), 'base64'));
  };

  writeDataUri('TEX_URI', 'tripo-albedo.jpg');
  writeDataUri('NRM_URI', 'tripo-normal.jpg');
  writeDataUri('ORM_URI', 'tripo-orm.jpg');

  // 3. BINDA (28 inverse-bind source matrices) + J_A joints dictionary
  const bindaMatch = tripoSrc.match(/const\s+BINDA\s*=\s*(\[[\s\S]*?\]);/);
  const jaMatch = tripoSrc.match(/const\s+J_A\s*=\s*(\{[\s\S]*?\});/);
  if (!bindaMatch || !jaMatch) {
    throw new Error('Failed to extract BINDA or J_A from 08k_tripo.js');
  }
  const binda = JSON.parse(bindaMatch[1]);
  const joints = JSON.parse(jaMatch[1]);

  fs.writeFileSync(
    path.join(outAssets, 'tripo-binda.json'),
    JSON.stringify({ binda, joints })
  );

  // Verify sizes
  const files = [
    ...fs.readdirSync(outAssets).map((f) => path.join(outAssets, f)),
    ...fs.readdirSync(outFonts).map((f) => path.join(outFonts, f)),
  ];
  let totalBytes = 0;
  for (const fp of files) {
    const st = fs.statSync(fp);
    totalBytes += st.size;
    console.log(`${path.relative(rootDir, fp).padEnd(42)} ${(st.size / 1024).toFixed(1)} KB`);
  }
  console.log(`Total extracted Cold Smoke runtime assets: ${(totalBytes / 1024).toFixed(1)} KB`);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
