import { expect, it } from 'vitest';
import { generate, type RequestIR } from '../src/index';
const request:RequestIR={method:'GET',baseUrl:'http://127.0.0.1',path:'/slow',parameters:[],headers:[],security:[]};
for(const language of ['swift','objc'])for(const timeoutMs of [0,1250,10000])it(`${language} exports configured timeout ${timeoutMs}`,()=>{
 const code=generate({language,client:'nsurlsession',request:{...request,timeoutMs}});
 const value=timeoutMs===0?(language==='swift'?'Double.greatestFiniteMagnitude':'DBL_MAX'):String(timeoutMs/1000);
 expect(code).toContain(`timeoutIntervalForRequest = ${value}`);
 expect(code).toContain(`timeoutIntervalForResource = ${value}`);
 if(language==='swift')expect(code).toContain('swiftc -parse-as-library main.swift');
 else {
  expect(code).toContain('#import <Foundation/Foundation.h>');
  if(timeoutMs===0)expect(code).toContain('deadline = DISPATCH_TIME_FOREVER');
  else expect(code).toContain(`(int64_t)(${timeoutMs} * 1000000.0)`);
 }
});
for(const language of ['swift','objc'])it(`${language} preserves the body's media type`,()=>{
 const code=generate({language,client:'nsurlsession',request:{...request,method:'POST',body:{mediaType:'application/json',value:{hello:'world'}}}});
 expect(code).toContain('application/json');
 expect(code).toContain('Content-Type');
});
