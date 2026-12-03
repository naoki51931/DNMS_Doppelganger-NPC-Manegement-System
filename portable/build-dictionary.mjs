// Build-time JMdict import. Common flags are not a frequency ranking.
import {gunzipSync} from 'node:zlib';
import {writeFile} from 'node:fs/promises';
const api='https://api.github.com/repos/scriptin/jmdict-simplified/releases/latest';
const r=await fetch(api);if(!r.ok)throw Error('JMdict release '+r.status);
const release=await r.json();const asset=release.assets.find(a=>/^jmdict-eng-common-.*\.json\.tgz$/.test(a.name));if(!asset)throw Error('Common English JMdict archive unavailable');
const f=await fetch(asset.browser_download_url);if(!f.ok)throw Error('JMdict download '+f.status);
const tar=gunzipSync(Buffer.from(await f.arrayBuffer()));let data;
for(let p=0;p+512<=tar.length;){const name=tar.toString('utf8',p,p+100).replace(/\0.*$/,'');const size=parseInt(tar.toString('ascii',p+124,p+136).replace(/\0.*$/,'').trim(),8);if(!Number.isFinite(size))break;if(name.endsWith('.json')){data=JSON.parse(tar.toString('utf8',p+512,p+512+size));break;}p+=512+Math.ceil(size/512)*512;}
if(!Array.isArray(data?.words))throw Error('Unexpected JMdict format');
const seen=new Set(),words=[];for(const w of data.words){const form=w.kanji.find(x=>x.common)?.text??w.kana.find(x=>x.common)?.text;if(!form||seen.has(form))continue;seen.add(form);words.push({form,reading:w.kana[0]?.text??form,pos:[...new Set(w.sense.flatMap(s=>s.partOfSpeech))],meaning:w.sense.flatMap(s=>s.gloss.map(g=>g.text)).slice(0,3)});if(words.length===5000)break;}
if(words.length!==5000)throw Error('Expected 5000 unique words');
await writeFile(process.argv[2]??'dictionary.json',JSON.stringify({source:'EDRDG JMdict / scriptin/jmdict-simplified',license:'CC BY-SA 4.0',release:release.tag_name,words}));
