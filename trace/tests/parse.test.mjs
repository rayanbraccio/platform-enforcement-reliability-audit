import test from 'node:test';
import assert from 'node:assert/strict';
import {parseFile} from '../dist/parse.mjs';

const file = (text, name='cases.csv') => new File([text], name);
test('BOM, French semicolon CSV, escaped quotes, accents and quoted CRLF',async()=>{
  const text='\ufeffID;Montant;Détail\r\n001;1,20;"Précision ""urgente""; FR\r\nFR"\r\n';
  assert.deepEqual(await parseFile(file(text)), [
    {name:'cases',headers:['ID','Montant','Détail'],rows:[['001','1,20','Précision "urgente"; FR\r\nFR']]}
  ]);
});
test('quoted header, empty headers, duplicates, sparse rows and blank lines',async()=>{
  assert.deepEqual(await parseFile(file('\n"ID, numéro",,Date,Date\n002,,,,V\n,,,\n003\n'),'en'), [
    {name:'cases',headers:['ID, numéro','Column 2','Date','Date (2)','Column 5'],rows:[['002','','','','V'],['003','','','','']]}
  ]);
});
test('TSV and Excel delimiter directives',async()=>{
  assert.deepEqual((await parseFile(file('a\tb\tc\r"1"\t2\t3','test.TSV')))[0].rows,[['1','2','3']]);
  assert.deepEqual((await parseFile(file('sep=;\r\na;b\r\n1;2')))[0].headers,['a','b']);
});
test('Latin-1 accented input and UTF-16LE BOM',async()=>{
  assert.equal((await parseFile(file(Buffer.from('id;état\n012;validé','latin1'))))[0].rows[0][1],'validé');
  assert.equal((await parseFile(file(Buffer.from('\ufeffid\tétat\n001\tété','utf16le'))))[0].rows[0][1],'été');
});
test('data and formulas stay plain text',async()=>{
  const raw='=2+2,"<span> test </span>"," 000 "';
  assert.deepEqual((await parseFile(file('a,b,c\n'+raw)))[0].rows,[['=2+2','<span> test </span>',' 000 ']]);
});
test('unknown, corrupt, blank and malformed input are rejected',async()=>{
  await assert.rejects(parseFile(file('x','a.xls')), /CSV, TSV/);
  await assert.rejects(parseFile(file('random','broken.xlsx'),'en'), /workbook/);
  await assert.rejects(parseFile(file('id,date\n,,\n')), /Aucune donnée/);
  await assert.rejects(parseFile(file('id,date\n1,"2')), /guillemets/);
  await assert.rejects(parseFile(file('a\nb\u0000c')), /illisible/);
});
test('bounded input, columns and rows',async()=>{
  await assert.rejects(parseFile({name:'big.csv',size:12582913}),/12 Mio/);
  await assert.rejects(parseFile(file('id,'.repeat(128)+'too many\n1')), /128/);
  const max='id\n'+'1\n'.repeat(100000);
  assert.equal((await parseFile(file(max)))[0].rows.length,100000);
  await assert.rejects(parseFile(file(max+'1')), /100 000/);
});
