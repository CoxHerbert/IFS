import { test } from 'node:test'
import assert from 'node:assert/strict'
import { storage } from '../src/utils/storage.ts'
const values=new Map()
globalThis.localStorage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)}
test('reads an existing H5 token without changing its value',()=>{values.set('market-token','original.jwt.token');assert.equal(storage.get('market-token'),'original.jwt.token')})
test('restores dictionaries and edit drafts stored by uni-app',()=>{for(const [key,data] of [['market-kind-dict',[{label:'供给',value:'supply'}]],['market-edit',{id:12,origin:'宁波',price:1200}]]){values.set(key,JSON.stringify({type:'object',data}));assert.deepEqual(storage.get(key),data)}})
test('round trips new portal data and removes logout credentials',()=>{storage.set('market-token','new.jwt.token');assert.equal(storage.get('market-token'),'new.jwt.token');storage.set('market-edit',{id:9});assert.deepEqual(storage.get('market-edit'),{id:9});storage.remove('market-token');assert.equal(storage.get('market-token'),'')})
