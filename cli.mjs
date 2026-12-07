import {readFileSync} from 'node:fs';
import {calculate,optimize} from './engine.mjs';
try {
  const [, , command, path, ...flags]=process.argv;
  if(!['calc','optimize'].includes(command)||!path||flags.some(f=>!['--merge'].includes(f))||(command==='calc'&&flags.length))throw new Error('用法：node cli.mjs calc|optimize INPUT.json [--merge]');
  const input=JSON.parse(readFileSync(path==='-'?0:path,'utf8'));
  const result=command==='calc'?calculate(input):optimize(input,{allowMerge:flags.includes('--merge')});
  console.log(JSON.stringify(result,null,2));
} catch (error) { console.error(error.message);process.exitCode=1; }
