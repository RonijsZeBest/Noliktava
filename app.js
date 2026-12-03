const $=(selector)=>document.querySelector(selector);

const esc=(value)=>String(value==null?"":value).replace(/[&<>"']/g,(character)=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;",
})[character],);
const mem={

};
function store(key,value){
    try{
        if(value===undefined){
            return localStorage.getItem(key);

        }localStorage.setItem(key,value);

    }catch(error){
        if(value===undefined){
            return mem[key]||null;

        }mem[key]=value;

    }
}async function hash(value){
    try{
        const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(`stash$${value}`),);
        return[...new Uint8Array(bytes)].map((byte)=>byte.toString(16).padStart(2,"0")).join("");

    }catch(error){
        let result=5381;
        for(const character of`stash$${value}`){
            result=(result*33)^character.charCodeAt(0);
            result>>>=0;

        }return`f${result}`;

    }
}const ROLES={
    admin:"Administrators",worker:"Noliktavas darbinieks",sorter:"Plauktu kārtotājs",
};
const PERM={
    admin:["users.manage","roles.manage","product.add","product.edit","product.delete","report",],worker:["product.add","product.edit","order.create","order.status","report"],sorter:["product.view","place","condition","report"],
};
const MENU={
    admin:[["home","Sākums","home"],["addp","Pievienot produktu","plus"],["addu","Pievienot lietotāju","plus"],["users","Lietotāji","user"],],worker:[["home","Sākums","home"],["order","Veikt pasūtījumu","truck"],["report","Sagatavot atskaiti","report"],],sorter:[["home","Sākums","home"],["place","Izvietot preces","place"],["report","Sagatavot atskaiti","report"],["entry","Datu ievade","user"],],
};
const STAT=["Jauns","Apstrādē","Komplektēts","Nosūtīts","Piegādēts","Atcelts"];
const CONDS=["Labs","Nepieciešama pārbaude","Bojāts","Trūkst"];
const IC={
    home:'<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',plus:'<path d="M12 5v14M5 12h14"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6z"/>',truck:'<path d="M2 6h12v10H2zM14 9h4l4 4v3h-8z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',report:'<path d="M3 21V5h11v16zM14 9h7v12h-7zM6 8h5M6 12h5M6 16h5"/>',place:'<path d="M3 5h18v14H3zM3 10h18M8 5v14"/>',exit:'<path d="M10 4H4v16h6M15 8l4 4-4 4M19 12H9"/>',
};
const icon=(name)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[name]}</svg>`;
let DB;
let me=null;
let view="home";
let filter="";
let tries={

};
let toastT;
const can=(permission)=>!!me&&PERM[me.role].includes(permission);
const now=()=>new Date().toLocaleString("lv-LV");
function save(){
    store("stash_db",JSON.stringify(DB));

}function logA(action){
    DB.log.unshift({
        t:now(),u:me?me.username:"-",a:action,
    });
    DB.log=DB.log.slice(0,300);
    save();

}function toast(message){
    clearTimeout(toastT);
    document.querySelectorAll(".toast").forEach((item)=>item.remove());
    const element=document.createElement("div");
    element.className="toast";
    element.setAttribute("role","status");
    element.textContent=message;
    document.body.appendChild(element);
    toastT=setTimeout(()=>element.remove(),3200);

}function deny(){
    toast("Jums nav tiesību veikt šo darbību.");
    return false;

}async function init(){
    const raw=store("stash_db");
    if(raw){
        try{
            DB=JSON.parse(raw);

        }catch(error){

        }
    }if(!DB||!DB.users){
        const makeUser=async(username,name,password,role)=>({
            username,name,pass:await hash(password),role,
        });
        DB={
            users:[await makeUser("admin","Anna Admine","Admin123!","admin"),await makeUser("darbinieks","Dainis Darbinieks","Darbs123!","worker"),await makeUser("kartotajs","Kristīne Kārtotāja","Kartot123!","sorter"),],products:[{
                id:1,name:"Skrūvgriezis komplekts",qty:120,price:12.5,loc:"Noliktava 1",cond:"Labs",note:"",
            },{
                id:2,name:"Darba cimdi(pāris)",qty:340,price:2.9,loc:"Noliktava 1",cond:"Labs",note:"",
            },{
                id:3,name:"LED lampa 10W",qty:8,price:4.2,loc:"Noliktava 2",cond:"Nepieciešama pārbaude",note:"Bojāts iepakojums",
            },],orders:[{
                id:1,client:"SIA Būvmeistars",pid:1,qty:10,status:"Jauns",by:"darbinieks",date:now(),
            },],log:[],
        };
        save();

    }DB.products.forEach((product)=>{
        delete product.sku;if(product.loc==="A-01-02"||product.loc==="B-03-01"){
            product.loc="Noliktava 1";
        }else if(product.loc==="C-02-04"){
            product.loc="Noliktava 2";
        }else if(!product.loc){
            product.loc="Noliktava 1";
        }
    });
    save();
    render();

}function render(){
    if(!me){
        $("#root").innerHTML=`<div class="login"><h1 class="brand">Noliktava</h1>
      <form class="box" data-f="login" autocomplete="off"><label for="u">Lietotājvārds</label><input id="u" name="u" required maxlength="20"><label for="p">Parole</label><input id="p" name="p" type="password" required maxlength="64"><div class="err" id="e"></div><button class="btn" style="width:100%;
margin-top:8px">Pieslēgties</button></form>
      <p class="hint">Testa konti: admin / Admin123!, darbinieks / Darbs123!, kartotajs / Kartot123!</p></div>`;
        return;

    }if(!MENU[me.role].some((item)=>item[0]===view)){
        view="home";

    }const nav=MENU[me.role].map((item)=>`<button data-a="nav" data-v="${
  item[0]
}
" class="${
  view===item[0]?"on":""
}
">${icon(item[2])}${item[1]}</button>`,).join("")+`<button data-a="logout">${icon("exit")}Iziet</button>`;
    $("#root").innerHTML=`<div class="app"><aside><h1 class="brand">Noliktava</h1><nav>${nav}</nav><div class="who">${esc(me.name)}<br>${ROLES[me.role]}</div></aside><main>${views[view]()}</main></div>`;

}const pname=(id)=>{
    const product=DB.products.find((item)=>item.id===id);
    return product?product.name:"(dzēsts)";

};
const fm=(amount)=>Number(amount).toFixed(2)+"€";
function prodTable(){
    const query=filter.toLowerCase();
    const products=DB.products.filter((product)=>!query||(product.name+product.loc).toLowerCase().includes(query),);
    const canManageProducts=can("product.edit")||can("product.delete");
    return`<div class="row noprint"><input type="search" placeholder="Meklēt pēc nosaukuma vai vietas" value="${
  esc(filter)
}
" data-a="search" aria-label="Meklēt">${can("product.add") && view === "home" && me.role !== "admin" ? '<button class="btn" data-a="newp">Pievienot produktu</button>' : ""}</div>
    <div class="tw"><table><tr><th>Nosaukums</th><th>Daudzums</th><th>Cena</th><th>Vieta</th><th>Stāvoklis</th>${canManageProducts ? "<th></th>" : ""}</tr>${products
      .map(
        (product) =>
          `<tr><td>${
        esc(product.name)
    }</td><td class="${
  product.qty<10?"warn":""
}
">${
        product.qty
    }</td><td>${
        fm(product.price)
    }</td><td>${
        esc(product.loc||"Noliktava 1")
    }</td><td class="${
  product.cond==="Labs"?"ok":"bad"
}
">${
        esc(product.cond)
    }</td>${
        canManageProducts?`<td>${can("product.edit") ? `<button class="btn g s"data-a="editp"data-id="${
  product.id
}
">Labot</button>` : ""}${can("product.delete") ? `<button class="btn d s"data-a="delp"data-id="${
  product.id
}
">Dzēst</button>` : ""}</td>`:""
    }</tr>`,
      )
      .join("") || `<tr><td colspan="${
  canManageProducts?6:5
}
">Nav atrastu preču.</td></tr>`}</table></div>`;

}function orderTable(){
    return`<div class="tw"><table><tr><th>Nr.</th><th>Klients</th><th>Prece</th><th>Skaits</th><th>Statuss</th><th>Izveidoja</th><th>Datums</th></tr>${DB.orders
    .map((order) => {
      const statusIndex = STAT.indexOf(order.status);
      const options =
        can("order.status") && statusIndex < 4
          ? [
              order.status,
              STAT[statusIndex + 1],
              ...(statusIndex < 3 ? ["Atcelts"] : []),
            ]
          : [order.status];

      return `<tr><td>${
        order.id
    }</td><td>${
        esc(order.client)
    }</td><td>${
        esc(pname(order.pid))
    }</td><td>${
        order.qty
    }</td><td>${
        can("order.status")&&options.length>1?`<select data-a="status" data-id="${
  order.id
}
" aria-label="Statuss">${options.map((status) => `<option${
            status===order.status?"selected":""
        }>${
            status
        }</option>`).join("")}</select>`:esc(order.status)
    }</td><td>${
        esc(order.by)
    }</td><td>${
        esc(order.date)
    }</td></tr>`;
    })
    .join("") || '<tr><td colspan="7">Pasūtījumu vēl nav.</td></tr>'}</table></div>`;

}const stats=()=>{
    const products=DB.products;
    const activeOrders=DB.orders.filter((order)=>["Jauns","Apstrādē","Komplektēts"].includes(order.status),).length;
    const problemProducts=products.filter((product)=>product.cond!=="Labs").length;
    return`<div class="stats"><div class="stat"><b>${products.length}</b><span>Preču veidi</span></div><div class="stat"><b>${products.reduce((total, product) => total + product.qty, 0)}</b><span>Vienības noliktavā</span></div><div class="stat"><b>${activeOrders}</b><span>Aktīvie pasūtījumi</span></div><div class="stat"><b>${problemProducts}</b><span>Preces ar problēmām</span></div></div>`;

};
const pOpts=(onlyAvailable)=>DB.products.filter((product)=>!onlyAvailable||product.qty>0).map((product)=>`<option value="${
  product.id
}
">${esc(product.name)}${onlyAvailable ? `(${
    product.qty
})` : ""}</option>`,).join("");
const F=(label,name,value="",type="text",attributes="")=>`<label for="${
  name
}
">${label}</label><input id="${
  name
}
" name="${
  name
}
" type="${
  type
}
" value="${
  esc(value)
}
" ${attributes}>`;
const prodFields=(product)=>F("Nosaukums","name",product.name,"text",'required minlength="2" maxlength="60"')+F("Daudzums","qty",product.qty??0,"number",'required min="0" max="100000" step="1"')+F("Cena(€)","price",product.price??0,"number",'required min="0" max="100000" step="0.01"')+F("Atrašanās vieta","loc",product.loc||"","text",'maxlength="50"');
const views={
    home(){
        const title={
            admin:"Administratora panelis",worker:"Noliktavas darbinieka panelis",sorter:"Plauktu kārtotāja panelis",
        }[me.role];
        let content=`<h1>${title}</h1><p class="sub">Sveiki, ${esc(me.name)}!</p>${stats()}<h2>Preces noliktavā</h2>${prodTable()}`;
        if(me.role!=="sorter"){
            content+=`<h2>Pasūtījumi</h2>${orderTable()}`;

        }if(me.role==="admin"){
            content+=`<h2>Atskaites</h2>${reportBox()}`;

        }return content;

    },addp(){
        return`<h1>Pievienot produktu</h1><p class="sub">Jauna prece noliktavas datos.</p><form class="box form" data-f="addp">${prodFields({})}<div class="err"></div><button class="btn">Saglabāt produktu</button></form>`;

    },addu(){
        return`<h1>Pievienot lietotāju</h1><p class="sub">Izveidojiet kontu un piešķiriet lomu.</p><form class="box form" data-f="addu" autocomplete="off">${F("Vārds,uzvārds", "name", "", "text", 'required minlength="3" maxlength="50"')}${F("Lietotājvārds(3–20 burti,cipari,_)", "username", "", "text", 'required maxlength="20"')}${F("Parole(vismaz 8 simboli,burts un cipars)", "pass", "", "password", 'required minlength="8" maxlength="64"')}<label for="role">Loma</label><select id="role" name="role">${Object.entries(ROLES)
      .map(([key, role]) => `<option value="${
  key
}
">${
            role
        }</option>`)
      .join("")}</select><div class="err"></div><button class="btn">Izveidot lietotāju</button></form>`;

    },users(){
        return`<h1>Lietotāji</h1><p class="sub">Pārvaldiet kontus, lomas un piekļuves tiesības.</p><div class="tw"><table><tr><th>Vārds</th><th>Lietotājvārds</th><th>Loma</th><th></th></tr>${DB.users
      .map(
        (user) =>
          `<tr><td>${
            esc(user.name)
        }</td><td>${
            esc(user.username)
        }</td><td>${
            ROLES[user.role]
        }</td><td><button class="btn g s"data-a="editu"data-u="${
  esc(user.username)
}
">Labot</button>${
            user.username!==me.username?`<button class="btn d s" data-a="delu" data-u="${
  esc(user.username)
}
">Dzēst</button>`:""
        }</td></tr>`,
      )
      .join("")}</table></div>`;

    },order(){
        return`<h1>Veikt pasūtījumu</h1><p class="sub">Izveidojiet pasūtījumu un sekojiet tā izpildei.</p><form class="box form" data-f="order">${F("Klients", "client", "", "text", 'required minlength="2" maxlength="60"')}<label for="pid">Prece</label><select id="pid" name="pid" required>${pOpts(true)}</select>${F("Skaits", "qty", "1", "number", 'required min="1" max="100000" step="1"')}<div class="err"></div><button class="btn">Izveidot pasūtījumu</button></form><h2>Visi pasūtījumi</h2>${orderTable()}`;

    },place(){
        const recentChanges=DB.log.filter((entry)=>entry.a.startsWith("Izvietojums")).slice(0,10);
        return`<h1>Izvietot preces</h1><p class="sub">Reģistrējiet vai atjauniniet preces atrašanās vietu.</p><form class="box form" data-f="place"><label for="pid">Prece</label><select id="pid" name="pid" required>${pOpts()}</select>${F("Jaunā vieta", "loc", "", "text", 'maxlength="50"')}<div class="err"></div><button class="btn">Saglabāt izvietojumu</button></form><h2>Pēdējās izmaiņas</h2><div class="tw"><table><tr><th>Laiks</th><th>Lietotājs</th><th>Izmaiņa</th></tr>${recentChanges
      .map(
        (entry) =>
          `<tr><td>${
            esc(entry.t)
        }</td><td>${
            esc(entry.u)
        }</td><td>${
            esc(entry.a)
        }</td></tr>`,
      )
      .join("") || '<tr><td colspan="3">Izmaiņu vēl nav.</td></tr>'}</table></div>`;

    },entry(){
        return`<h1>Datu ievade</h1><p class="sub">Atjauniniet preces stāvokli un pievienojiet piezīmi.</p><form class="box form" data-f="entry"><label for="pid">Prece</label><select id="pid" name="pid" required>${pOpts()}</select><label for="cond">Stāvoklis</label><select id="cond" name="cond">${CONDS.map((condition) => `<option>${
            condition
        }</option>`).join("")}</select><label for="note">Piezīme</label><textarea id="note" name="note" maxlength="200" rows="3"></textarea><div class="err"></div><button class="btn">Saglabāt stāvokli</button></form>`;

    },report(){
        return`<h1>Sagatavot atskaiti</h1><p class="sub">Izvēlieties atskaites veidu.</p>${reportBox()}`;

    },
};
let repType=null;
function repTypes(){
    if(me.role==="sorter"){
        return[["place","Preču izvietojums un stāvoklis"]];

    }return[["stock","Noliktavas atlikums"],["orders","Pasūtījumu pārskats"],...(me.role==="admin"?[["log","Darbību žurnāls"],["usr","Lietotāju saraksts"],]:[]),];

}function repData(type){
    const products=DB.products;
    if(type==="place"){
        return[["Nosaukums","Vieta","Stāvoklis","Piezīme"],...products.map((product)=>[product.name,product.loc||"Noliktava 1",product.cond,product.note||"",]),];

    }if(type==="stock"){
        return[["Nosaukums","Daudzums","Cena","Vērtība(€)"],...products.map((product)=>[product.name,product.qty,fm(product.price),(product.qty*product.price).toFixed(2),]),["Kopā",products.reduce((total,product)=>total+product.qty,0),"",products.reduce((total,product)=>total+product.qty*product.price,0).toFixed(2),],];

    }if(type==="orders"){
        return[["Nr.","Klients","Prece","Skaits","Statuss","Datums"],...DB.orders.map((order)=>[order.id,order.client,pname(order.pid),order.qty,order.status,order.date,]),];

    }if(type==="log"){
        return[["Laiks","Lietotājs","Darbība"],...DB.log.map((entry)=>[entry.t,entry.u,entry.a]),];

    }if(type==="usr"){
        return[["Vārds","Lietotājvārds","Loma"],...DB.users.map((user)=>[user.name,user.username,ROLES[user.role]]),];

    }
}function reportBox(){
    const types=repTypes();
    const selectedType=types.some((item)=>item[0]===repType)?repType:types[0][0];
    const data=repData(selectedType);
    return`<div class="row"><select data-a="rtype" aria-label="Atskaites veids">${types
    .map(
      (item) =>
        `<option value="${
  item[0]
}
"${
        item[0]===selectedType?"selected":""
    }>${
        item[1]
    }</option>`,
    )
    .join("")}<\/select></div>
    <p class="sub">Atskaite sagatavota: ${now()} · ${esc(me.name)}</p><div class="tw"><table><tr>${data[0].map((cell) => `<th>${
        esc(cell)
    }</th>`).join("")}</tr>${data
      .slice(1)
      .map((row) => `<tr>${
        row.map((cell)=>`<td>${esc(cell)}</td>`).join("")
    }</tr>`)
      .join("") || `<tr><td colspan="${
  data[0].length
}
">Nav datu.</td></tr>`}</table></div>`;

}function modal(title,body,formId,data){
    const overlay=document.createElement("div");
    overlay.className="ov";
    overlay.id="modal";
    overlay.innerHTML=`<form class="box" data-f="${
  formId
}
" ${data || ""} role="dialog" aria-label="${
  esc(title)
}
"><h1 style="font-size:20px">${esc(title)}</h1>${body}<div class="err"></div><div class="row"><button class="btn">Saglabāt</button><button type="button" class="btn g" data-a="close">Atcelt</button></div></form>`;
    document.body.appendChild(overlay);
    const firstInput=overlay.querySelector("input,select");
    if(firstInput){
        firstInput.focus();

    }
}const closeM=()=>{
    const modalElement=$("#modal");
    if(modalElement){
        modalElement.remove();

    }
};
function vProd(formData){
    const name=formData.name.trim();
    const loc=formData.loc.trim();
    const qty=Number(formData.qty);
    const price=Number(formData.price);
    if(name.length<2||name.length>60){
        return["Nosaukumam jābūt 2–60 simbolu garam."];

    }if(!Number.isInteger(qty)||qty<0||qty>100000){
        return["Daudzumam jābūt veselam skaitlim no 0 līdz 100 000."];

    }if(!(price>=0&&price<=100000)){
        return["Cenai jābūt no 0 līdz 100 000."];

    }if(loc.length>50){
        return["Atrašanās vieta nedrīkst pārsniegt 50 rakstzīmes."];

    }return[null,{
        name,loc:loc||"Noliktava 1",qty,price
    }];

}const vPass=(password)=>password.length<8||password.length>64||!/[A-Za-z]/.test(password)||!/\d/.test(password)?"Parolei jābūt 8–64 simbolus garai ar vismaz vienu burtu un ciparu.":null;
document.addEventListener("click",(event)=>{
    const button=event.target.closest("[data-a]");if(!button||button.tagName==="SELECT"||button.tagName==="INPUT"){
        return;
    }const action=button.dataset.a;const id=Number(button.dataset.id);if(action==="nav"){
        view=button.dataset.v;filter="";render();
    }else if(action==="logout"){
        logA("Izrakstīšanās");me=null;view="home";render();
    }else if(action==="close"){
        closeM();
    }else if(action==="newp"){
        if(!can("product.add")){
            return deny();
        }modal("Jauna prece",prodFields({

        }),"addp-m");
    }else if(action==="editp"){
        if(!can("product.edit")){
            return deny();
        }const product=DB.products.find((item)=>item.id===id);modal("Labot preci",prodFields(product),"editp",`data-id="${
  id
}
"`);
    }else if(action==="delp"){
        if(!can("product.delete")){
            return deny();
        }const product=DB.products.find((item)=>item.id===id);if(product&&confirm(`Dzēst preci “${product.name}”?`)){
            DB.products=DB.products.filter((item)=>item.id!==id);logA(`Dzēsta prece ${product.name}`);render();toast("Prece izdzēsta.");
        }
    }else if(action==="editu"){
        if(!can("users.manage")){
            return deny();
        }const user=DB.users.find((item)=>item.username===button.dataset.u);const userFields=F("Vārds,uzvārds","name",user.name,"text",'required minlength="3" maxlength="50"')+`<label for="role">Loma</label><select id="role" name="role"${user.username === me.username ? "disabled" : ""}>${Object.entries(
        ROLES,
      )
        .map(
          ([key, role]) =>
            `<option value="${
  key
}
"${
            key===user.role?"selected":""
        }>${
            role
        }</option>`,
        )
        .join("")}</select>`+F("Jauna parole(atstājiet tukšu,ja nemaina)","pass","","password",'maxlength="64" autocomplete="new-password"',);modal("Labot lietotāju",userFields,"editu",`data-u="${
  esc(user.username)
}
"`,);
    }else if(action==="delu"){
        if(!can("users.manage")){
            return deny();
        }const username=button.dataset.u;if(username===me.username){
            return toast("Savu kontu dzēst nedrīkst.");
        }if(confirm(`Dzēst lietotāju “${username}”?`)){
            DB.users=DB.users.filter((user)=>user.username!==username);logA(`Dzēsts lietotājs ${username}`);render();toast("Lietotājs izdzēsts.");
        }
    }
});
document.addEventListener("input",(event)=>{
    if(event.target.dataset.a==="search"){
        filter=event.target.value;const position=event.target.selectionStart;render();const searchInput=$('[data-a="search"]');searchInput.focus();searchInput.setSelectionRange(position,position);
    }
});
document.addEventListener("change",(event)=>{
    const target=event.target;const action=target.dataset.a;if(action==="rtype"){
        if(!can("report")){
            return deny();
        }repType=target.value;render();
    }else if(action==="status"){
        if(!can("order.status")){
            render();return deny();
        }const order=DB.orders.find((item)=>item.id===Number(target.dataset.id));const nextIndex=STAT.indexOf(target.value);const currentIndex=STAT.indexOf(order.status);if(nextIndex!==currentIndex+1&&!(target.value==="Atcelts"&&currentIndex<3)){
            render();return toast("Nederīga statusa maiņa.");
        }if(target.value==="Atcelts"){
            const product=DB.products.find((item)=>item.id===order.pid);if(product){
                product.qty+=order.qty;
            }
        }logA(`Pasūtījums #${order.id}: ${order.status} → ${target.value}`);order.status=target.value;save();render();toast("Statuss atjaunināts.");
    }
});
document.addEventListener("submit",async(event)=>{
    event.preventDefault();const form=event.target;const id=form.dataset.f;if(!id){
        return;
    }const formData=Object.fromEntries(new FormData(form));const errorMessage=form.querySelector(".err");const fail=(message)=>{
        errorMessage.textContent=message;return;
    };if(id==="login"){
        const username=formData.u.trim().toLowerCase();const attempt=tries[username]||{
            n:0,until:0
        };if(Date.now()<attempt.until){
            return fail("Pārāk daudz mēģinājumu.Mēģiniet pēc 30 sekundēm.");
        }const user=DB.users.find((item)=>item.username===username);const passwordHash=await hash(formData.p);if(!user||user.pass!==passwordHash){
            attempt.n++;if(attempt.n>=5){
                attempt.until=Date.now()+30000;attempt.n=0;
            }tries[username]=attempt;return fail("Nepareizs lietotājvārds vai parole.");
        }tries[username]={
            n:0,until:0
        };me={
            username:user.username,name:user.name,role:user.role
        };view="home";logA("Pieslēgšanās");render();return;
    }if(!me){
        return;
    }if(id==="addp"||id==="addp-m"){
        if(!can("product.add")){
            return deny();
        }const[message,productData]=vProd(formData);if(message){
            return fail(message);
        }DB.products.push({
            id:Math.max(0,...DB.products.map((product)=>product.id))+1,...productData,cond:"Labs",note:"",
        });logA(`Pievienota prece ${productData.name}`);closeM();view=me.role==="admin"?"addp":"home";render();toast("Prece pievienota.");
    }else if(id==="editp"){
        if(!can("product.edit")){
            return deny();
        }const productId=Number(form.dataset.id);const product=DB.products.find((item)=>item.id===productId);const[message,productData]=vProd(formData);if(message){
            return fail(message);
        }Object.assign(product,productData);logA(`Atjaunota prece ${productData.name}`);closeM();render();toast("Prece atjaunināta.");
    }else if(id==="addu"){
        if(!can("users.manage")){
            return deny();
        }const name=formData.name.trim();const username=formData.username.trim().toLowerCase();if(name.length<3){
            return fail("Ievadiet vārdu un uzvārdu.");
        }if(!/^[a-z0-9_]{3,20}$/.test(username)){
            return fail('Lietotājvārds: 3–20 latīņu burti, cipari vai “_”.');
        }if(DB.users.some((user)=>user.username===username)){
            return fail("Šāds lietotājvārds jau eksistē.");
        }const passwordError=vPass(formData.pass);if(passwordError){
            return fail(passwordError);
        }if(!ROLES[formData.role]){
            return fail("Nederīga loma.");
        }DB.users.push({
            username,name,pass:await hash(formData.pass),role:formData.role,
        });logA(`Izveidots lietotājs ${username} (${ROLES[formData.role]})`);form.reset();toast("Lietotājs izveidots.");
    }else if(id==="editu"){
        if(!can("users.manage")){
            return deny();
        }const user=DB.users.find((item)=>item.username===form.dataset.u);if(formData.name.trim().length<3){
            return fail("Ievadiet vārdu un uzvārdu.");
        }if(formData.pass){
            const passwordError=vPass(formData.pass);if(passwordError){
                return fail(passwordError);
            }user.pass=await hash(formData.pass);
        }if(formData.role&&user.username!==me.username){
            if(!can("roles.manage")){
                return deny();
            }if(!ROLES[formData.role]){
                return fail("Nederīga loma.");
            }if(user.role!==formData.role){
                logA(`Lietotāja ${user.username} loma: ${ROLES[user.role]} → ${ROLES[formData.role]}`,);
            }user.role=formData.role;
        }user.name=formData.name.trim();logA(`Atjaunots lietotājs ${user.username}`);closeM();render();toast("Lietotājs atjaunināts.");
    }else if(id==="order"){
        if(!can("order.create")){
            return deny();
        }const product=DB.products.find((item)=>item.id===Number(formData.pid),);const quantity=Number(formData.qty);const client=formData.client.trim();if(client.length<2){
            return fail("Ievadiet klienta nosaukumu.");
        }if(!product){
            return fail("Izvēlieties preci.");
        }if(!Number.isInteger(quantity)||quantity<1){
            return fail("Skaitam jābūt veselam skaitlim,vismaz 1.");
        }if(quantity>product.qty){
            return fail(`Noliktavā ir tikai ${product.qty} vienības.`);
        }product.qty-=quantity;const order={
            id:Math.max(0,...DB.orders.map((item)=>item.id))+1,client,pid:product.id,qty:quantity,status:"Jauns",by:me.username,date:now(),
        };DB.orders.push(order);logA(`Izveidots pasūtījums #${order.id}`);render();toast("Pasūtījums izveidots.");
    }else if(id==="place"){
        if(!can("place")){
            return deny();
        }const product=DB.products.find((item)=>item.id===Number(formData.pid),);const location=formData.loc.trim()||"Noliktava 1";if(!product){
            return fail("Izvēlieties preci.");
        }if(location.length>50){
            return fail("Atrašanās vieta nedrīkst pārsniegt 50 rakstzīmes.");
        }logA(`Izvietojums: ${product.name} ${product.loc || "—"} → ${location}`);product.loc=location;save();render();toast("Izvietojums saglabāts.");
    }else if(id==="entry"){
        if(!can("condition")){
            return deny();
        }const product=DB.products.find((item)=>item.id===Number(formData.pid),);if(!product||!CONDS.includes(formData.cond)){
            return fail("Pārbaudiet ievadītos datus.");
        }product.cond=formData.cond;product.note=formData.note.trim().slice(0,200);logA(`Stāvoklis: ${product.name} → ${product.cond}`);render();toast("Stāvoklis saglabāts.");
    }
});
init();

