const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Controle Financeiro</title><style>body{font:15px system-ui;margin:0;background:#f3f5f8;color:#1d2939}.wrap{max-width:1050px;margin:auto;padding:22px}.head{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap}.muted{color:#667085;font-size:13px}.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:20px 0}.card,.panel{background:white;border:1px solid #e2e6ec;border-radius:12px;padding:16px;margin-bottom:14px}.value{font-size:25px;font-weight:700;margin-top:6px}.green{color:#16845b}.red{color:#bd4545}h1{font-size:25px;margin:0}h2{font-size:17px;margin:0 0 14px}form.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}label{display:flex;flex-direction:column;gap:5px;font-size:12px;color:#596579}input,select{border:1px solid #d6dce5;border-radius:7px;padding:10px;font:inherit;min-width:0}button{border:0;border-radius:7px;padding:10px 14px;background:#244363;color:white;cursor:pointer}button.alt{background:#edf1f5;color:#24364b}button.del{background:#fff0f0;color:#ae3838}table{width:100%;border-collapse:collapse;font-size:13px}td,th{padding:10px 6px;text-align:left;border-bottom:1px solid #edf0f3}th{color:#667085}.right{text-align:right}.toolbar{display:flex;gap:8px;align-items:end;flex-wrap:wrap}.toolbar label{min-width:145px}.file{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #edf0f3}.empty{padding:16px;text-align:center;color:#667085}.actions{display:flex;gap:5px}@media(max-width:650px){.wrap{padding:13px}.cards{grid-template-columns:1fr}form.grid{grid-template-columns:1fr 1fr}.hide{display:none}table{font-size:12px}}</style></head><body><main class="wrap"><header class="head"><div><h1>Controle Financeiro</h1><div class="muted">Painel compartilhado de receitas, despesas e extratos</div></div><span class="muted">Acesso por link</span></header><section class="cards"><div class="card"><div class="muted">Saldo</div><div id="balance" class="value">R$ 0,00</div></div><div class="card"><div class="muted">Receitas</div><div id="income" class="value green">R$ 0,00</div></div><div class="card"><div class="muted">Despesas</div><div id="expense" class="value red">R$ 0,00</div></div><div class="card"><div class="muted">A receber</div><div id="pending" class="value">R$ 0,00</div></div></section><section class="panel"><h2>Novo lançamento</h2><form id="tx" class="grid" method="POST" action="/submit"><label>Tipo<select name="direction"><option value="expense">Despesa</option><option value="income">Receita</option></select></label><label>Situação<select name="status"><option value="received">Recebido</option><option value="pending">Pendente</option></select></label><label>Data<input type="date" name="transaction_date" required></label><label>Descrição<input name="description" required maxlength="160"></label><label>Valor (R$)<input type="number" name="amount" min=".01" step=".01" required></label><label>Categoria<input name="category" maxlength="60"></label><label>Conta / origem<input name="account_label" maxlength="80"></label><label style="grid-column:span 2">Observações<input name="notes" maxlength="300"></label><div><button>Salvar lançamento</button></div></form><div id="msg" class="muted"></div></section><section class="panel"><div class="toolbar"><label>De<input id="from" type="date"></label><label>Até<input id="to" type="date"></label><button class="alt" id="filter" type="button">Filtrar</button><button class="alt" id="clear" type="button">Limpar</button></div><h2 style="margin-top:18px">Movimentações</h2><div style="overflow:auto"><table><thead><tr><th>Data</th><th>Descrição</th><th class="hide">Categoria</th><th>Tipo</th><th class="right">Valor</th><th></th></tr></thead><tbody id="rows"></tbody></table></div><div id="empty" class="empty" hidden>Nenhum lançamento encontrado.</div></section><section class="panel"><h2>Extratos em PNG</h2><form id="upload" class="toolbar" method="POST" action="/upload" enctype="multipart/form-data"><label style="flex:1">Imagem PNG<input type="file" id="png" name="png" accept="image/png" required></label><label style="flex:1">Descrição<input id="note" name="notes" maxlength="120" placeholder="Ex.: Extrato de dezembro"></label><button>Anexar extrato</button></form><div class="muted">Limite de 700 KB por imagem.</div><div id="files"></div></section></main><script>
const $=s=>document.querySelector(s), fmt=n=>new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(n/100);let items=[];
async function api(path,opt){const r=await fetch("/api"+path,opt||{});const j=await r.json();if(!r.ok)throw Error(j.error||"Erro");return j}
function esc(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function range(){return "?from="+encodeURIComponent($("#from").value)+"&to="+encodeURIComponent($("#to").value)}
async function load(){try{const s=await api("/summary"+range());$("#balance").textContent=fmt(s.income-s.expense);$("#income").textContent=fmt(s.income);$("#expense").textContent=fmt(s.expense);$("#pending").textContent=fmt(s.pending||0);const t=await api("/transactions"+range());items=t.items;$("#rows").innerHTML=items.map(x=>"<tr><td>"+x.transaction_date.split("-").reverse().join("/")+"</td><td>"+esc(x.description)+"</td><td class=hide>"+esc(x.category||"—")+"</td><td>"+(x.direction==="income"?"Receita":"Despesa")+"</td><td class=right>"+fmt(x.amount_cents)+"</td><td><div class=actions><button class=alt type=button onclick=\"editTx('"+x.id+"')\">Editar</button><button class=del type=button onclick=\"delTx('"+x.id+"')\">Excluir</button></div></td></tr>").join("");$("#empty").hidden=items.length>0;await loadFiles()}catch(e){alert(e.message)}}
$("#tx").addEventListener("submit",async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));v.amount_cents=Math.round(Number(v.amount)*100);delete v.amount;try{await api("/transactions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(v)});e.target.reset();$("#msg").textContent="Lançamento salvo.";load()}catch(x){alert(x.message)}});
window.editTx=async id=>{const x=items.find(a=>a.id===id);const d=prompt("Descrição:",x.description);if(d===null)return;const a=prompt("Valor em reais:",(x.amount_cents/100).toFixed(2));if(a===null)return;try{await api("/transactions/"+id,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({...x,description:d,amount_cents:Math.round(Number(a)*100)})});load()}catch(e){alert(e.message)}};
window.delTx=async id=>{if(confirm("Excluir este lançamento?")){await api("/transactions/"+id,{method:"DELETE"});load()}};
$("#filter").onclick=load;$("#clear").onclick=()=>{$("#from").value="";$("#to").value="";load()};
async function loadFiles(){const j=await api("/statements");$("#files").innerHTML=j.items.map(x=>"<div class=file><div>"+esc(x.original_filename)+"<div class=muted>"+esc(x.notes||"")+" · "+new Date(x.uploaded_at).toLocaleString("pt-BR")+"</div></div><div class=actions><a target=_blank href=/api/statements/"+x.id+"/file>Abrir</a><button class=del type=button onclick=\"delFile('"+x.id+"')\">Excluir</button></div></div>").join("")||"<div class=empty>Nenhum extrato anexado.</div>"}
$("#upload").addEventListener("submit",async e=>{e.preventDefault();const f=$("#png").files[0];if(!f||f.type!=="image/png")return alert("Selecione um PNG.");if(f.size>700*1024)return alert("Imagem acima de 700 KB.");const data=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)});try{await api("/statements",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({filename:f.name,data_url:data,notes:$("#note").value})});e.target.reset();loadFiles()}catch(x){alert(x.message)}});
window.delFile=async id=>{if(confirm("Excluir este extrato?")){await api("/statements/"+id,{method:"DELETE"});loadFiles()}};
load();
</script></body></html>`;

async function ensureSchema(env) {
  await env.DB.exec(`
    CREATE TABLE IF NOT EXISTS transactions (id TEXT PRIMARY KEY, transaction_date TEXT NOT NULL, description TEXT NOT NULL, amount_cents INTEGER NOT NULL, direction TEXT NOT NULL, category TEXT, account_label TEXT, notes TEXT, source_statement_id TEXT, created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'received');
    CREATE TABLE IF NOT EXISTS statement_uploads (id TEXT PRIMARY KEY, original_filename TEXT NOT NULL, mime_type TEXT NOT NULL, file_size_bytes INTEGER NOT NULL, storage_key TEXT NOT NULL, sha256 TEXT, uploaded_by TEXT, uploaded_at TEXT NOT NULL, processing_status TEXT, extracted_text TEXT, notes TEXT, file_data TEXT);
    CREATE TABLE IF NOT EXISTS audit_log (id TEXT PRIMARY KEY, actor_email TEXT, action TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT NOT NULL, created_at TEXT NOT NULL, details_json TEXT);
    CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(transaction_date);
    CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category);
    CREATE INDEX IF NOT EXISTS idx_statements_uploaded_at ON statement_uploads(uploaded_at);
  `);
  const cols = await env.DB.prepare("PRAGMA table_info(transactions)").all();
  if (!cols.results.some(c => c.name === "status")) await env.DB.exec("ALTER TABLE transactions ADD COLUMN status TEXT NOT NULL DEFAULT 'received'");
  const marker = await env.DB.prepare("SELECT value FROM app_meta WHERE key='december-2026-payroll-seed'").first();
  if (!marker) {
    const now = new Date().toISOString();
    const rows = [
      ["seed-dec-2026-1512","2026-12-15","Pagamento de salário recebido — 15/12",61500,"income","Salário recebido","Dezembro/2026","Pagamento parcial recebido; demonstrativo de salário de dezembro.","received"],
      ["seed-dec-2026-2212","2026-12-22","Pagamento de salário recebido — 22/12",70000,"income","Salário recebido","Dezembro/2026","Pagamento parcial recebido; demonstrativo de salário de dezembro.","received"],
      ["seed-dec-2026-pending","2026-12-22","Saldo pendente do salário — dezembro",78500,"income","Salário a receber","Dezembro/2026","Pendente de recebimento. Salário bruto R$ 2.500,00; desconto único R$ 200,00; 5ª parcela do empréstimo R$ 200,00; líquido R$ 2.100,00; recebido R$ 1.315,00.","pending"]
    ];
    for (const v of rows) await env.DB.prepare("INSERT OR IGNORE INTO transactions (id,transaction_date,description,amount_cents,direction,category,account_label,notes,created_by,created_at,updated_at,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)").bind(v[0],v[1],v[2],v[3],v[4],v[5],v[6],v[7],"shared",now,now,v[8]).run();
    await env.DB.prepare("INSERT OR REPLACE INTO app_meta (key,value) VALUES ('december-2026-payroll-seed',?)").bind(now).run();
  }
}

export default { async fetch(request,env) {
 const url=new URL(request.url), cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET,POST,PUT,DELETE,OPTIONS","Access-Control-Allow-Headers":"Content-Type"};
 if(request.method==="OPTIONS")return new Response(null,{headers:cors});
 const json=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{"Content-Type":"application/json; charset=utf-8",...cors}});
 const run=(q,...a)=>env.DB.prepare(q).bind(...a).run(), all=(q,...a)=>env.DB.prepare(q).bind(...a).all(), one=(q,...a)=>env.DB.prepare(q).bind(...a).first();
 const audit=(action,type,id)=>run("INSERT INTO audit_log (id,actor_email,action,entity_type,entity_id,created_at,details_json) VALUES (?,?,?,?,?,?,?)",crypto.randomUUID(),"shared",action,type,id,new Date().toISOString(),"{}");
 try{
  await ensureSchema(env);
  if(url.pathname==="/"&&request.method==="GET"&&url.searchParams.has("description")&&url.searchParams.has("amount")){
   const v=url.searchParams, date=v.get("transaction_date"), description=v.get("description"), amount=Math.round(Number(v.get("amount"))*100), direction=v.get("direction");
   if(date&&description&&Number.isInteger(amount)&&amount>0&&["income","expense"].includes(direction)){
     const prior=await one("SELECT id FROM transactions WHERE transaction_date=? AND description=? AND amount_cents=? AND direction=? LIMIT 1",date,description,amount,direction);
     if(!prior){const id=crypto.randomUUID(),now=new Date().toISOString();await run("INSERT INTO transactions (id,transaction_date,description,amount_cents,direction,category,account_label,notes,created_by,created_at,updated_at,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",id,date,description,amount,direction,v.get("category")||null,v.get("account_label")||null,v.get("notes")||null,"shared",now,now,v.get("status")==="pending"?"pending":"received");await audit("create","transaction",id);}
   }
   return Response.redirect(new URL("/",url),303);
  }
  if(url.pathname==="/submit"&&request.method==="POST"){
   const v=await request.formData(),date=String(v.get("transaction_date")||""),description=String(v.get("description")||""),amount=Math.round(Number(v.get("amount"))*100),direction=String(v.get("direction")||"");
   if(!date||!description||!Number.isInteger(amount)||amount<1||!["income","expense"].includes(direction))return new Response("Confira os campos do lançamento.",{status:400});
   const id=crypto.randomUUID(),now=new Date().toISOString();await run("INSERT INTO transactions (id,transaction_date,description,amount_cents,direction,category,account_label,notes,created_by,created_at,updated_at,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",id,date,description,amount,direction,String(v.get("category")||""),String(v.get("account_label")||""),String(v.get("notes")||""),"shared",now,now,String(v.get("status")||"received")==="pending"?"pending":"received");await audit("create","transaction",id);return Response.redirect(new URL("/",url),303);
  }
  if(url.pathname==="/upload"&&request.method==="POST"){
   const v=await request.formData(),file=v.get("png");
   if(!file||typeof file.arrayBuffer!=="function"||file.type!=="image/png")return new Response("Selecione um arquivo PNG.",{status:400});
   if(file.size>700*1024)return new Response("Imagem acima do limite de 700 KB.",{status:400});
   const bytes=new Uint8Array(await file.arrayBuffer());let binary="";for(let i=0;i<bytes.length;i++)binary+=String.fromCharCode(bytes[i]);const data="data:image/png;base64,"+btoa(binary);
   const id=crypto.randomUUID(),now=new Date().toISOString(),name=String(file.name||"extrato.png").slice(0,180),notes=String(v.get("notes")||"").slice(0,120);
   await run("INSERT INTO statement_uploads (id,original_filename,mime_type,file_size_bytes,storage_key,sha256,uploaded_by,uploaded_at,processing_status,file_data,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?)",id,name,"image/png",file.size,id,null,"shared",now,"uploaded",data,notes);await audit("upload","statement",id);return Response.redirect(new URL("/",url),303);
  }
  if(url.pathname==="/"&&request.method==="GET"){
 const totals=await all("SELECT direction,status,SUM(amount_cents) total FROM transactions GROUP BY direction,status");
 const income=Number(totals.results.find(x=>x.direction==="income"&&x.status==="received")?.total||0);
 const expense=Number(totals.results.find(x=>x.direction==="expense"&&x.status==="received")?.total||0);
 const pending=Number(totals.results.filter(x=>x.direction==="income"&&x.status==="pending").reduce((n,x)=>n+Number(x.total||0),0));
 const txs=await all("SELECT id,transaction_date,description,amount_cents,direction,category,status FROM transactions ORDER BY transaction_date DESC,created_at DESC");
 const money=n=>new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(n/100);
 const safe=v=>String(v||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 let page=html.replace('<div id="balance" class="value">R$ 0,00</div>','<div id="balance" class="value">'+money(income-expense)+'</div>').replace('<div id="income" class="value green">R$ 0,00</div>','<div id="income" class="value green">'+money(income)+'</div>').replace('<div id="expense" class="value red">R$ 0,00</div>','<div id="expense" class="value red">'+money(expense)+'</div>').replace('<div id="pending" class="value">R$ 0,00</div>','<div id="pending" class="value">'+money(pending)+'</div>');
 const trs=txs.results.map(x=>'<tr><td>'+x.transaction_date.split("-").reverse().join("/")+'</td><td>'+safe(x.description)+'</td><td class="hide">'+safe(x.category||"—")+'</td><td>'+(x.direction==="income"?"Receita":"Despesa")+(x.status==="pending"?" · Pendente":"")+'</td><td class="right">'+money(x.amount_cents)+'</td><td></td></tr>').join("");
 page=page.replace('<tbody id="rows"></tbody>','<tbody id="rows">'+trs+'</tbody>').replace('<div id="empty" class="empty" hidden>Nenhum lançamento encontrado.</div>',txs.results.length?'<div id="empty" class="empty" hidden>Nenhum lançamento encontrado.</div>':'<div id="empty" class="empty">Nenhum lançamento encontrado.</div>');
 return new Response(page,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store, no-cache, must-revalidate"}});
 };
  if(!url.pathname.startsWith("/api/"))return new Response("Not found",{status:404});
  if(url.pathname==="/api/summary"&&request.method==="GET"){
   const w=[],a=[];if(url.searchParams.get("from")){w.push("transaction_date>=?");a.push(url.searchParams.get("from"))}if(url.searchParams.get("to")){w.push("transaction_date<=?");a.push(url.searchParams.get("to"))}
   const r=await all("SELECT direction,status,SUM(amount_cents) total FROM transactions"+(w.length?" WHERE "+w.join(" AND "):"")+" GROUP BY direction,status",...a);
   return json({income:Number(r.results.find(x=>x.direction==="income"&&x.status==="received")?.total||0),expense:Number(r.results.find(x=>x.direction==="expense"&&x.status==="received")?.total||0),pending:Number(r.results.filter(x=>x.direction==="income"&&x.status==="pending").reduce((n,x)=>n+Number(x.total||0),0))});
  }
  if(url.pathname==="/api/transactions"&&request.method==="GET"){
   const w=[],a=[];if(url.searchParams.get("from")){w.push("transaction_date>=?");a.push(url.searchParams.get("from"))}if(url.searchParams.get("to")){w.push("transaction_date<=?");a.push(url.searchParams.get("to"))}
   const r=await all("SELECT id,transaction_date,description,amount_cents,direction,category,account_label,notes,status FROM transactions"+(w.length?" WHERE "+w.join(" AND "):"")+" ORDER BY transaction_date DESC,created_at DESC",...a);return json({items:r.results});
  }
  if(url.pathname==="/api/transactions"&&request.method==="POST"){
   const v=await request.json();if(!v.transaction_date||!v.description||!Number.isInteger(v.amount_cents)||v.amount_cents<1||!["income","expense"].includes(v.direction))return json({error:"Confira os campos obrigatórios."},400);
   const id=crypto.randomUUID(),now=new Date().toISOString();await run("INSERT INTO transactions (id,transaction_date,description,amount_cents,direction,category,account_label,notes,created_by,created_at,updated_at,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",id,v.transaction_date,v.description,v.amount_cents,v.direction,v.category||null,v.account_label||null,v.notes||null,"shared",now,now,v.status==="pending"?"pending":"received");await audit("create","transaction",id);return json({id},201);
  }
  const tx=url.pathname.match(/^\/api\/transactions\/([a-f0-9-]+)$/i);
  if(tx&&request.method==="PUT"){
   const v=await request.json();if(!v.transaction_date||!v.description||!Number.isInteger(v.amount_cents)||v.amount_cents<1||!["income","expense"].includes(v.direction))return json({error:"Dados inválidos."},400);
   await run("UPDATE transactions SET transaction_date=?,description=?,amount_cents=?,direction=?,category=?,account_label=?,notes=?,updated_at=?,status=? WHERE id=?",v.transaction_date,v.description,v.amount_cents,v.direction,v.category||null,v.account_label||null,v.notes||null,new Date().toISOString(),v.status==="pending"?"pending":"received",tx[1]);await audit("update","transaction",tx[1]);return json({ok:true});
  }
  if(tx&&request.method==="DELETE"){await run("DELETE FROM transactions WHERE id=?",tx[1]);await audit("delete","transaction",tx[1]);return json({ok:true})}
  if(url.pathname==="/api/statements"&&request.method==="GET"){const r=await all("SELECT id,original_filename,file_size_bytes,uploaded_at,notes FROM statement_uploads ORDER BY uploaded_at DESC");return json({items:r.results})}
  if(url.pathname==="/api/statements"&&request.method==="POST"){
   const v=await request.json();if(typeof v.data_url!=="string"||!v.data_url.startsWith("data:image/png;base64,")||v.data_url.length>1000000)return json({error:"PNG inválido ou acima de 700 KB."},400);
   const id=crypto.randomUUID(),now=new Date().toISOString(),name=String(v.filename||"extrato.png").slice(0,180),note=String(v.notes||"").slice(0,120),b64=v.data_url.split(",")[1],size=Math.floor(b64.length*3/4);
   await run("INSERT INTO statement_uploads (id,original_filename,mime_type,file_size_bytes,storage_key,sha256,uploaded_by,uploaded_at,processing_status,file_data,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?)",id,name,"image/png",size,id,null,"shared",now,"pending",v.data_url,note);await audit("upload","statement",id);return json({id},201);
  }
  const file=url.pathname.match(/^\/api\/statements\/([a-f0-9-]+)\/file$/i);
  if(file&&request.method==="GET"){const r=await one("SELECT original_filename,file_data FROM statement_uploads WHERE id=?",file[1]);if(!r||!r.file_data)return new Response("Not found",{status:404});const bytes=Uint8Array.from(atob(r.file_data.split(",")[1]),c=>c.charCodeAt(0));return new Response(bytes,{headers:{"Content-Type":"image/png","Content-Disposition":"inline; filename=\""+String(r.original_filename).replace(/["\r\n]/g,"")+"\"","Cache-Control":"no-store"}})}
  const st=url.pathname.match(/^\/api\/statements\/([a-f0-9-]+)$/i);if(st&&request.method==="DELETE"){await run("DELETE FROM statement_uploads WHERE id=?",st[1]);await audit("delete","statement",st[1]);return json({ok:true})}
  return json({error:"Rota não encontrada."},404);
 }catch(e){return json({error:e.message||"Erro interno."},500)}
}};
