import {randomUUID} from 'node:crypto';

function extractAdaptionText(payload){
  if(typeof payload.output_text==='string' && payload.output_text.trim()) return payload.output_text;
  const parts=[];
  for(const item of payload.output||[]){
    if(item.type==='message') for(const content of item.content||[]){
      if(content.type==='output_text' && typeof content.text==='string') parts.push(content.text);
    }
  }
  return parts.join("\n").trim();
}

export async function llmJson(system,user){
 const adaptionKey=(process.env.ADAPTION_API_KEY||'').trim();
 const openaiKey=(process.env.OPENAI_API_KEY||'').trim();
 if(adaptionKey){
  const model=(process.env.ADAPTION_MODEL||'qwen3.5-397b').trim();
  const response=await fetch('https://api.adaptionlabs.ai/api/v1/responses',{
   method:'POST',
   headers:{'content-type':'application/json',authorization:`Bearer ${adaptionKey}`},
   body:JSON.stringify({model,instructions:`${system}\nReturn one valid JSON object only. Do not wrap it in Markdown fences.`,input:user,temperature:0.1,max_output_tokens:5000})
  });
  if(!response.ok){const body=await response.text();throw new Error(`Adaption API returned ${response.status}: ${body.slice(0,300)}`)}
  const payload=await response.json();
  const content=extractAdaptionText(payload);
  if(!content) throw new Error('Adaption returned an empty response');
  let result;
  try{result=JSON.parse(content)}catch{const match=content.match(/\{[\s\S]*\}/);if(!match)throw new Error('Adaption did not return valid JSON');result=JSON.parse(match[0])}
  return {available:true,provider:'Adaption Labs',model:payload.model||model,result};
 }
 if(openaiKey){
  const endpoint=(process.env.LLM_BASE_URL||'https://api.openai.com/v1').replace(/\/$/,'');
  const model=process.env.LLM_MODEL||'gpt-4.1-mini';
  const response=await fetch(`${endpoint}/chat/completions`,{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${openaiKey}`},body:JSON.stringify({model,temperature:0.1,response_format:{type:'json_object'},messages:[{role:'system',content:system},{role:'user',content:user}]})});
  if(!response.ok){const body=await response.text();throw new Error(`LLM provider returned ${response.status}: ${body.slice(0,300)}`)}
  const payload=await response.json();const content=payload.choices?.[0]?.message?.content;if(!content)throw new Error('LLM returned an empty response');
  return {available:true,provider:'OpenAI-compatible',model,result:JSON.parse(content)};
 }
 return {available:false,reason:'Configure ADAPTION_API_KEY (recommended) or OPENAI_API_KEY on the server. Deterministic checks remain available.'};
}
export const id=()=>randomUUID();
