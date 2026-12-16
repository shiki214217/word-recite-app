// 构建脚本：将 src/main.js 打包为 www/app.js
// 用法：node scripts/build.mjs [--watch]
import { build, context } from 'esbuild';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const options = {
  entryPoints: [path.join(root, 'src/main.js')],
  bundle: true,
  outfile: path.join(root, 'www/app.js'),
  format: 'iife',
  target: ['es2020'],
  charset: 'utf8',
  minify: false,
  sourcemap: false,
  logLevel: 'info',
  loader: { '.json': 'json' },
};

const watch = process.argv.includes('--watch');
if (watch) {
  const ctx = await context(options);
  await ctx.watch();
  console.log('[build] watching src/ ...');
} else {
  await build(options);
  console.log('[build] www/app.js 已生成');
}
